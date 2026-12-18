"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MangaItem, ChapterItem, ChapterPages } from "@/lib/types";
import { saveReadingProgress } from "@/lib/storage";
import {
  ChevronLeft,
  ChevronRight,
  Sliders,
  Columns,
  Maximize2,
  Minimize2,
  BookOpen,
  List,
  X,
  Palette,
  Gauge,
  ExternalLink,
} from "lucide-react";

interface Props {
  manga: MangaItem;
  chapter: ChapterPages;
  allChapters: ChapterItem[];
  initialPage?: number;
}

export default function ReaderClient({
  manga,
  chapter,
  allChapters,
  initialPage = 0,
}: Props) {
  const router = useRouter();
  const safeInitialPage = Number.isFinite(initialPage)
    ? Math.max(0, Math.min(initialPage, Math.max(0, chapter.pages.length - 1)))
    : 0;
  const [readingMode, setReadingMode] = useState<"webtoon" | "paged">("webtoon");
  const [currentPage, setCurrentPage] = useState(safeInitialPage);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [dataSaver, setDataSaver] = useState(false);
  const [showToolbar, setShowToolbar] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showChapterDrawer, setShowChapterDrawer] = useState(false);
  const [theme, setTheme] = useState<"black" | "dark" | "sepia">("black");

  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const didRestoreInitialRef = useRef(false);

  const hasDataSaver = Boolean(chapter.dataSaverPages && chapter.dataSaverPages.length > 0);
  const activePages =
    dataSaver && chapter.dataSaverPages && chapter.dataSaverPages.length > 0
      ? chapter.dataSaverPages
      : chapter.pages;
  pageRefs.current.length = activePages.length;

  // Sort chapters ascending and isolate in-app readable chapters for prev/next navigation
  const sortedChapters = [...allChapters].sort(
    (a, b) => (parseFloat(a.chapter) || 0) - (parseFloat(b.chapter) || 0)
  );
  const readableChapters = sortedChapters.filter(
    (c) => c.id === chapter.chapterId || (!c.externalUrl && c.pagesCount !== 0)
  );
  const currentIndex = readableChapters.findIndex((c) => c.id === chapter.chapterId);
  const prevChapter = currentIndex > 0 ? readableChapters[currentIndex - 1] : null;
  const nextChapter =
    currentIndex !== -1 && currentIndex < readableChapters.length - 1
      ? readableChapters[currentIndex + 1]
      : null;

  // Background color style based on theme
  const bgStyles = {
    black: "bg-black text-white",
    dark: "bg-zinc-950 text-zinc-100",
    sepia: "bg-[#181412] text-[#e7d8c9]",
  }[theme];

  // Save progress whenever page changes
  useEffect(() => {
    saveReadingProgress({
      mangaId: manga.id,
      title: manga.title,
      coverUrl: manga.coverUrl,
      source: manga.source,
      lastChapterId: chapter.chapterId,
      lastChapterNumber: chapter.chapterNumber,
      lastPage: currentPage,
    });
  }, [currentPage, chapter.chapterId, chapter.chapterNumber, manga]);

  // Handle Fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Keyboard navigation for Paged Mode
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (readingMode !== "paged") return;
      if (e.key === "ArrowRight" || e.key === " ") {
        setCurrentPage((prev) => Math.min(prev + 1, activePages.length - 1));
      } else if (e.key === "ArrowLeft") {
        setCurrentPage((prev) => Math.max(prev - 1, 0));
      }
    },
    [readingMode, activePages.length]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Accurately compute both continuous scroll progress and active page (works scrolling both down & up, and for tall images)
  const updateWebtoonProgress = useCallback(() => {
    if (readingMode !== "webtoon" || activePages.length === 0) return;

    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    const currentScroll = window.scrollY;

    if (maxScroll <= 0) {
      setScrollProgress(100);
    } else {
      const ratio = Math.min(1, Math.max(0, currentScroll / maxScroll));
      setScrollProgress(Math.round(ratio * 1000) / 10);
    }

    if (currentScroll <= 10) {
      setCurrentPage((prev) => (prev === 0 ? prev : 0));
      return;
    }

    if (maxScroll > 0 && currentScroll >= maxScroll - 10) {
      const lastIdx = activePages.length - 1;
      setCurrentPage((prev) => (prev === lastIdx ? prev : lastIdx));
      return;
    }

    const focalY = window.innerHeight * 0.4;
    let matchedIdx = -1;
    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < activePages.length; i++) {
      const el = pageRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();

      if (rect.top <= focalY && rect.bottom >= focalY) {
        matchedIdx = i;
        break;
      }

      const dist = focalY < rect.top ? rect.top - focalY : focalY - rect.bottom;
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = i;
      }
    }

    const detectedPage = matchedIdx !== -1 ? matchedIdx : closestIdx;
    setCurrentPage((prev) => (prev === detectedPage ? prev : detectedPage));
  }, [readingMode, activePages.length]);

  useEffect(() => {
    if (readingMode !== "webtoon") return;

    const scheduleUpdate = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updateWebtoonProgress();
      });
    };

    // Sync immediately and on scroll/resize
    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [readingMode, updateWebtoonProgress]);

  // Restore saved initial page position once on mount in Webtoon mode
  useEffect(() => {
    if (didRestoreInitialRef.current || readingMode !== "webtoon" || safeInitialPage <= 0) return;
    didRestoreInitialRef.current = true;
    const targetEl = pageRefs.current[safeInitialPage];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "auto", block: "start" });
      updateWebtoonProgress();
    }
  }, [safeInitialPage, readingMode, updateWebtoonProgress]);

  const pagedProgressPercent =
    activePages.length > 0
      ? Math.round(((currentPage + 1) / activePages.length) * 100)
      : 0;
  const barWidthPercent = readingMode === "webtoon" ? scrollProgress : pagedProgressPercent;
  const displayProgressPercent =
    readingMode === "webtoon" ? Math.round(scrollProgress) : pagedProgressPercent;

  return (
    <div className={`relative min-h-screen ${bgStyles} select-none transition-colors duration-200`}>
      {/* Top Floating Reading Progress Bar */}
      <div className="fixed top-0 inset-x-0 z-50 h-1 bg-zinc-900/50">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-[width] duration-75 ease-out"
          style={{ width: `${barWidthPercent}%` }}
        />
      </div>

      {/* Floating Top Header Bar */}
      <header
        className={`fixed top-1 inset-x-0 z-40 flex items-center justify-between border-b border-zinc-800/80 bg-zinc-950/90 px-3 sm:px-4 py-2.5 backdrop-blur-xl transition-transform duration-300 ${
          showToolbar ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href={`/manga/${manga.id}?source=${manga.source}&title=${encodeURIComponent(manga.title)}`}
            className="flex items-center gap-1 text-xs font-bold text-zinc-300 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline line-clamp-1 max-w-[180px]">
              {manga.title}
            </span>
          </Link>

          {/* Direct Chapter Selector Dropdown */}
          <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-1">
            <select
              value={chapter.chapterId}
              onChange={(e) => {
                router.push(`/read/${manga.id}/${e.target.value}?source=${manga.source}`);
              }}
              className="bg-transparent text-xs font-black text-indigo-400 focus:outline-none cursor-pointer max-w-[120px] sm:max-w-[180px]"
            >
              {[...readableChapters].reverse().map((c) => (
                <option key={c.id} value={c.id} className="bg-zinc-950 text-white">
                  Ch. {c.chapter} {c.title && c.title !== `Chapter ${c.chapter}` ? ` - ${c.title.slice(0, 15)}` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Chapter Drawer Toggle */}
          <button
            onClick={() => setShowChapterDrawer(true)}
            className="flex items-center gap-1 rounded-xl bg-zinc-900/90 border border-zinc-800 px-2.5 py-1 text-xs font-bold text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
            title="All Chapters Drawer"
          >
            <List className="h-3.5 w-3.5 text-indigo-400" />
            <span className="hidden sm:inline">List</span>
          </button>

          {/* Quality Switch (HD / Data Saver) */}
          {hasDataSaver && (
            <button
              onClick={() => setDataSaver((prev) => !prev)}
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                dataSaver
                  ? "bg-emerald-950/70 border-emerald-700/60 text-emerald-300"
                  : "bg-zinc-900/90 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white"
              }`}
              title={dataSaver ? "Data Saver (Fast)" : "Original Quality (HD)"}
            >
              <Gauge className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">{dataSaver ? "Saver" : "HD"}</span>
            </button>
          )}

          {/* Reading Mode Switch */}
          <button
            onClick={() =>
              setReadingMode(readingMode === "webtoon" ? "paged" : "webtoon")
            }
            className="flex items-center gap-1 rounded-xl bg-zinc-900/90 border border-zinc-800 px-2.5 py-1 text-xs font-bold text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
            title="Toggle Reading Mode"
          >
            {readingMode === "webtoon" ? (
              <>
                <Sliders className="h-3.5 w-3.5 text-purple-400" />
                <span className="hidden sm:inline">Webtoon</span>
              </>
            ) : (
              <>
                <Columns className="h-3.5 w-3.5 text-purple-400" />
                <span className="hidden sm:inline">Paged</span>
              </>
            )}
          </button>

          {/* Theme Switcher */}
          <button
            onClick={() => {
              const next = theme === "black" ? "dark" : theme === "dark" ? "sepia" : "black";
              setTheme(next);
            }}
            className="rounded-xl bg-zinc-900/90 border border-zinc-800 p-1.5 text-zinc-400 hover:text-white transition"
            title={`Theme: ${theme}`}
          >
            <Palette className="h-3.5 w-3.5" />
          </button>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="rounded-xl bg-zinc-900/90 border border-zinc-800 p-1.5 text-zinc-400 hover:text-white transition"
            title="Fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Main Reading Canvas */}
      <main
        className="w-full flex flex-col items-center justify-center pt-14 pb-24 cursor-pointer"
        onClick={() => setShowToolbar(!showToolbar)}
      >
        {readingMode === "webtoon" ? (
          /* Webtoon Continuous Scroll Mode */
          <div className="flex flex-col items-center w-full max-w-3xl mx-auto">
            {activePages.map((pageUrl, idx) => (
              <div
                key={`${dataSaver ? "saver" : "hd"}-${idx}`}
                ref={(el) => {
                  pageRefs.current[idx] = el;
                }}
                data-page-index={idx}
                className="w-full flex justify-center min-h-[300px] bg-transparent"
              >
                <img
                  src={pageUrl}
                  alt={`Page ${idx + 1}`}
                  loading={idx < 3 ? "eager" : "lazy"}
                  onLoad={updateWebtoonProgress}
                  className="w-full max-w-full h-auto object-contain block shadow-2xl"
                />
              </div>
            ))}
          </div>
        ) : (
          /* Paged Mode (Single Page Tap/Click) */
          <div className="relative w-full max-w-4xl h-[85vh] flex items-center justify-center">
            <img
              src={activePages[currentPage]}
              alt={`Page ${currentPage + 1}`}
              className="max-h-full max-w-full object-contain mx-auto shadow-2xl"
            />

            {/* Click Navigation Zones */}
            <div
              className="absolute left-0 inset-y-0 w-1/3 cursor-w-resize"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentPage((p) => Math.max(p - 1, 0));
              }}
            />
            <div
              className="absolute right-0 inset-y-0 w-1/3 cursor-e-resize"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentPage((p) => Math.min(p + 1, activePages.length - 1));
              }}
            />
          </div>
        )}

        {/* End of Chapter Card */}
        <div className="w-full max-w-xl mx-auto mt-14 p-8 rounded-3xl border border-zinc-800/80 bg-zinc-900/60 text-center backdrop-blur-xl shadow-2xl">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-950/80 border border-indigo-700/50 mx-auto mb-3">
            <BookOpen className="h-6 w-6 text-indigo-400" />
          </div>
          <h3 className="text-xl font-black text-white">
            End of Chapter {chapter.chapterNumber}
          </h3>
          <p className="text-xs text-zinc-400 mt-1 mb-6">
            All {activePages.length} pages completed.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {prevChapter && (
              <Link
                href={`/read/${manga.id}/${prevChapter.id}?source=${manga.source}`}
                prefetch={false}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-5 py-2.5 text-xs font-bold text-zinc-200 hover:bg-zinc-700 transition"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Prev (Ch. {prevChapter.chapter})</span>
              </Link>
            )}
            {nextChapter ? (
              <Link
                href={`/read/${manga.id}/${nextChapter.id}?source=${manga.source}`}
                prefetch={false}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:brightness-110 active:scale-95 transition"
              >
                <span>Next (Ch. {nextChapter.chapter})</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <span className="text-xs font-medium text-zinc-500">
                You are on the latest chapter
              </span>
            )}
          </div>
        </div>
      </main>

      {/* Floating Bottom Navigation Bar */}
      <footer
        className={`fixed bottom-0 inset-x-0 z-40 flex items-center justify-between border-t border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur-xl transition-transform duration-300 ${
          showToolbar ? "translate-y-0" : "translate-y-full"
        }`}
      >
        {/* Prev Chapter */}
        {prevChapter ? (
          <Link
            href={`/read/${manga.id}/${prevChapter.id}?source=${manga.source}`}
            prefetch={false}
            className="flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-white transition"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Ch. {prevChapter.chapter}</span>
          </Link>
        ) : (
          <div className="w-12" />
        )}

        {/* Page Progress Indicator & Paged Slider */}
        <div className="flex items-center gap-3 text-xs font-bold text-zinc-300">
          <span>
            {currentPage + 1} / {activePages.length} ({displayProgressPercent}%)
          </span>
          {readingMode === "paged" && (
            <input
              type="range"
              min={0}
              max={activePages.length - 1}
              value={currentPage}
              onChange={(e) => setCurrentPage(Number(e.target.value))}
              className="w-24 sm:w-36 accent-indigo-500 cursor-pointer"
            />
          )}
        </div>

        {/* Next Chapter */}
        {nextChapter ? (
          <Link
            href={`/read/${manga.id}/${nextChapter.id}?source=${manga.source}`}
            prefetch={false}
            className="flex items-center gap-1 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition"
          >
            <span className="hidden sm:inline">Ch. {nextChapter.chapter}</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        ) : (
          <div className="w-12" />
        )}
      </footer>

      {/* Slide-out Chapters Drawer */}
      {showChapterDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end"
          onClick={() => setShowChapterDrawer(false)}
        >
          <div
            className="w-full max-w-sm h-full bg-zinc-950 border-l border-zinc-800 p-5 flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <List className="h-4 w-4 text-indigo-400" />
                All Chapters ({sortedChapters.length})
              </h3>
              <button
                onClick={() => setShowChapterDrawer(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-900 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {[...sortedChapters].reverse().map((c) => {
                const isCurrent = c.id === chapter.chapterId;
                if (c.externalUrl) {
                  return (
                    <a
                      key={c.id}
                      href={c.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShowChapterDrawer(false)}
                      className="flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:border-amber-500/50 hover:text-amber-300"
                    >
                      <span>Chapter {c.chapter}</span>
                      <span className="inline-flex items-center gap-1 text-[10px] bg-amber-950/60 text-amber-300 border border-amber-800/60 px-2 py-0.5 rounded-full">
                        External
                        <ExternalLink className="h-2.5 w-2.5" />
                      </span>
                    </a>
                  );
                }

                return (
                  <Link
                    key={c.id}
                    href={`/read/${manga.id}/${c.id}?source=${manga.source}`}
                    prefetch={false}
                    onClick={() => setShowChapterDrawer(false)}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition ${
                      isCurrent
                        ? "bg-indigo-950/60 border-indigo-500 text-indigo-300 shadow-md shadow-indigo-500/10"
                        : "bg-zinc-900/60 border-zinc-800/80 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    }`}
                  >
                    <span>Chapter {c.chapter}</span>
                    {isCurrent && (
                      <span className="text-[10px] bg-indigo-500 text-white px-2 py-0.5 rounded-full">
                        Current
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
