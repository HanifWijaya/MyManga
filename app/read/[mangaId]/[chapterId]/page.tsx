import {
  getMangaDetails,
  getChapterPages,
  MangaDexRateLimitError,
  MangaDexExternalChapterError,
} from "@/lib/api";
import ReaderClient from "@/components/ReaderClient";
import RateLimitNotice from "@/components/RateLimitNotice";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, ChevronLeft } from "lucide-react";

interface PageProps {
  params: Promise<{ mangaId: string; chapterId: string }>;
  searchParams: Promise<{ source?: "mangadex" | "comick"; page?: string }>;
}

export default async function ReaderPage({ params, searchParams }: PageProps) {
  const { mangaId, chapterId } = await params;
  const { source, page } = await searchParams;
  const resolvedSource = source || "mangadex";
  const currentUrl = `/read/${mangaId}/${chapterId}?source=${resolvedSource}`;
  const detailUrl = `/manga/${mangaId}?source=${resolvedSource}`;

  const [detailsRes, pagesRes] = await Promise.allSettled([
    getMangaDetails(mangaId, resolvedSource),
    getChapterPages(chapterId, mangaId, resolvedSource),
  ]);

  const rateLimitErr =
    (detailsRes.status === "rejected" && detailsRes.reason instanceof MangaDexRateLimitError
      ? detailsRes.reason
      : null) ||
    (pagesRes.status === "rejected" && pagesRes.reason instanceof MangaDexRateLimitError
      ? pagesRes.reason
      : null);

  if (rateLimitErr) {
    return (
      <RateLimitNotice
        retryAfterSeconds={rateLimitErr.retryAfterSeconds}
        retryHref={currentUrl}
        backHref={detailUrl}
        backLabel="Back to Manga"
      />
    );
  }

  if (detailsRes.status === "rejected") {
    console.error("Failed to load manga details for chapter", detailsRes.reason);
    notFound();
  }

  const { manga, chapters } = detailsRes.value;
  const currentChapterObj = chapters.find((c) => c.id === chapterId);

  const isExternalChapter =
    Boolean(currentChapterObj?.externalUrl) ||
    currentChapterObj?.pagesCount === 0 ||
    (pagesRes.status === "rejected" && pagesRes.reason instanceof MangaDexExternalChapterError) ||
    (pagesRes.status === "fulfilled" && pagesRes.value.pages.length === 0);

  if (isExternalChapter) {
    const extUrl =
      currentChapterObj?.externalUrl ||
      (pagesRes.status === "rejected" && pagesRes.reason instanceof MangaDexExternalChapterError
        ? pagesRes.reason.externalUrl
        : undefined);

    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/70 p-8 text-center backdrop-blur-xl shadow-2xl">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-950/80 border border-amber-700/50 mx-auto mb-4">
            <ExternalLink className="h-6 w-6 text-amber-400" />
          </div>
          <h2 className="text-lg font-black text-white">Chapter Hosted Externally</h2>
          <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
            Chapter {currentChapterObj?.chapter || ""} untuk{" "}
            <span className="font-semibold text-zinc-200">{manga.title}</span> hanya tersedia di
            platform resmi eksternal dan tidak di-host langsung di server MangaDex.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {extUrl && (
              <a
                href={extUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-black hover:bg-amber-400 transition"
              >
                <span>Open Official Source</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <Link
              href={detailUrl}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800/80 px-4 py-2.5 text-xs font-bold text-zinc-200 hover:bg-zinc-700 transition"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back to Chapters</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (pagesRes.status === "rejected") {
    console.error("Failed to load chapter pages", pagesRes.reason);
    notFound();
  }

  const chapterPages = pagesRes.value;
  chapterPages.chapterNumber = currentChapterObj?.chapter || "";
  chapterPages.title = currentChapterObj?.title || "";

  const parsedPage = page ? parseInt(page, 10) : 0;
  const initialPage = Number.isFinite(parsedPage) ? parsedPage : 0;

  return (
    <ReaderClient
      key={chapterPages.chapterId}
      manga={manga}
      chapter={chapterPages}
      allChapters={chapters}
      initialPage={initialPage}
    />
  );
}
