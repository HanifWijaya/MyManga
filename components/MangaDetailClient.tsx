"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MangaItem, ChapterItem } from "@/lib/types";
import { isBookmarked, toggleBookmark } from "@/lib/storage";
import {
  Bookmark,
  BookOpen,
  ArrowUpDown,
  Search,
  Check,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Zap,
  ExternalLink,
} from "lucide-react";

interface Props {
  manga: MangaItem;
  chapters: ChapterItem[];
}

export default function MangaDetailClient({ manga, chapters }: Props) {
  const [bookmarked, setBookmarked] = useState(false);
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [chapterFilter, setChapterFilter] = useState("");
  const [isDescExpanded, setIsDescExpanded] = useState(false);

  useEffect(() => {
    setBookmarked(isBookmarked(manga.id));
  }, [manga.id]);

  const handleToggleBookmark = () => {
    const nextState = toggleBookmark({
      mangaId: manga.id,
      title: manga.title,
      coverUrl: manga.coverUrl,
      source: manga.source,
    });
    setBookmarked(nextState);
  };

  // Determine first chapter and latest chapter among chapters readable inside the app
  const sortedAsc = [...chapters].sort(
    (a, b) => (parseFloat(a.chapter) || 0) - (parseFloat(b.chapter) || 0)
  );
  const readableAsc = sortedAsc.filter((c) => !c.externalUrl && c.pagesCount !== 0);
  const firstChapter = readableAsc[0] || sortedAsc[0];
  const latestChapter =
    readableAsc.length > 1
      ? readableAsc[readableAsc.length - 1]
      : sortedAsc.length > 1
      ? sortedAsc[sortedAsc.length - 1]
      : null;

  // Filter & sort chapters
  const filteredChapters = chapters
    .filter((c) => {
      if (!chapterFilter.trim()) return true;
      const q = chapterFilter.toLowerCase();
      return (
        c.chapter.toLowerCase().includes(q) ||
        (c.title && c.title.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const numA = parseFloat(a.chapter) || 0;
      const numB = parseFloat(b.chapter) || 0;
      return sortOrder === "desc" ? numB - numA : numA - numB;
    });

  return (
    <div className="mt-8">
      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center gap-3 mb-8">
        {firstChapter &&
          (firstChapter.externalUrl ? (
            <a
              href={firstChapter.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-7 py-3.5 font-bold text-white shadow-xl shadow-indigo-600/30 hover:bg-indigo-500 active:scale-95 transition"
            >
              <ExternalLink className="h-5 w-5" />
              <span>Read First (Ch. {firstChapter.chapter})</span>
            </a>
          ) : (
            <Link
              href={`/read/${manga.id}/${firstChapter.id}?source=${manga.source}`}
              prefetch={false}
              className="flex items-center gap-2 rounded-2xl bg-indigo-600 px-7 py-3.5 font-bold text-white shadow-xl shadow-indigo-600/30 hover:bg-indigo-500 active:scale-95 transition"
            >
              <BookOpen className="h-5 w-5" />
              <span>Read First (Ch. {firstChapter.chapter})</span>
            </Link>
          ))}

        {latestChapter &&
          (latestChapter.externalUrl ? (
            <a
              href={latestChapter.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-2xl bg-zinc-900 border border-zinc-700/80 px-6 py-3.5 font-bold text-zinc-100 hover:bg-zinc-800 hover:border-zinc-600 active:scale-95 transition"
            >
              <ExternalLink className="h-4 w-4 text-amber-400" />
              <span>Read Latest (Ch. {latestChapter.chapter})</span>
            </a>
          ) : (
            <Link
              href={`/read/${manga.id}/${latestChapter.id}?source=${manga.source}`}
              prefetch={false}
              className="flex items-center gap-2 rounded-2xl bg-zinc-900 border border-zinc-700/80 px-6 py-3.5 font-bold text-zinc-100 hover:bg-zinc-800 hover:border-zinc-600 active:scale-95 transition"
            >
              <Zap className="h-4 w-4 text-amber-400" />
              <span>Read Latest (Ch. {latestChapter.chapter})</span>
            </Link>
          ))}

        <button
          onClick={handleToggleBookmark}
          className={`flex items-center gap-2 rounded-2xl border px-6 py-3.5 font-bold transition-all ${
            bookmarked
              ? "border-emerald-500/60 bg-emerald-950/40 text-emerald-300 shadow-lg shadow-emerald-500/10"
              : "border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700"
          }`}
        >
          {bookmarked ? (
            <>
              <Check className="h-5 w-5 text-emerald-400" />
              <span>In Library</span>
            </>
          ) : (
            <>
              <Bookmark className="h-5 w-5" />
              <span>Add to Library</span>
            </>
          )}
        </button>
      </div>

      {/* Description Box */}
      {manga.description && (
        <div className="mb-10 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-md">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            Synopsis
          </h3>
          <p
            className={`text-sm text-zinc-300 leading-relaxed font-normal ${
              !isDescExpanded ? "line-clamp-3" : ""
            }`}
          >
            {manga.description}
          </p>
          {manga.description.length > 200 && (
            <button
              onClick={() => setIsDescExpanded(!isDescExpanded)}
              className="mt-2.5 flex items-center gap-1 text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              {isDescExpanded ? (
                <>
                  Show Less <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Read Full Synopsis <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Chapter List Header & Controls */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
          <span>Chapters</span>
          <span className="rounded-full bg-zinc-800/90 border border-zinc-700/60 px-3 py-0.5 text-xs font-bold text-zinc-300">
            {chapters.length}
          </span>
        </h2>

        <div className="flex items-center gap-2.5">
          {/* Chapter Search Filter */}
          <div className="relative flex-1 sm:w-56">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search chapter..."
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-1.5 pl-8 pr-3 text-xs text-zinc-200 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Sort Order Toggle */}
          <button
            onClick={() => setSortOrder(sortOrder === "desc" ? "asc" : "desc")}
            className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-1.5 text-xs font-bold text-zinc-300 hover:bg-zinc-800 hover:text-white transition"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-indigo-400" />
            <span>{sortOrder === "desc" ? "Newest" : "Oldest"}</span>
          </button>
        </div>
      </div>

      {/* Chapter Cards Grid */}
      {filteredChapters.length === 0 ? (
        <div className="p-12 text-center text-sm font-medium text-zinc-500 rounded-2xl border border-zinc-800/60 bg-zinc-900/20">
          No chapters match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredChapters.map((chap) => {
            const isExternal = Boolean(chap.externalUrl || chap.pagesCount === 0);
            const innerContent = (
              <>
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-bold text-zinc-200 group-hover:text-indigo-400 transition-colors flex items-center gap-1.5">
                    <span>Chapter {chap.chapter}</span>
                    {isExternal && (
                      <ExternalLink className="h-3 w-3 text-amber-400 flex-shrink-0" />
                    )}
                  </span>
                  {chap.title && chap.title !== `Chapter ${chap.chapter}` && (
                    <p className="text-xs text-zinc-400 truncate mt-0.5 font-medium">
                      {chap.title}
                    </p>
                  )}
                </div>
                {isExternal ? (
                  <span className="text-[10px] font-semibold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded-md border border-amber-800/60 ml-2 flex-shrink-0">
                    {chap.scanlationGroup || "External"}
                  </span>
                ) : (
                  chap.scanlationGroup && (
                    <span className="text-[10px] font-semibold text-zinc-400 bg-zinc-950 px-2 py-0.5 rounded-md border border-zinc-800 ml-2 flex-shrink-0">
                      {chap.scanlationGroup}
                    </span>
                  )
                )}
              </>
            );

            if (chap.externalUrl) {
              return (
                <a
                  key={chap.id}
                  href={chap.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-900/40 hover:border-amber-500/50 hover:bg-zinc-900/90 transition-all duration-200"
                >
                  {innerContent}
                </a>
              );
            }

            return (
              <Link
                key={chap.id}
                href={`/read/${manga.id}/${chap.id}?source=${manga.source}`}
                prefetch={false}
                className="group flex items-center justify-between p-3.5 rounded-xl border border-zinc-800/80 bg-zinc-900/40 hover:border-indigo-500/50 hover:bg-zinc-900/90 transition-all duration-200"
              >
                {innerContent}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
