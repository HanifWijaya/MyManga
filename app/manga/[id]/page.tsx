import { getMangaDetails, MangaDexRateLimitError } from "@/lib/api";
import MangaDetailClient from "@/components/MangaDetailClient";
import RateLimitNotice from "@/components/RateLimitNotice";
import Link from "next/link";
import { ChevronLeft, Star, Layers, Calendar, User } from "lucide-react";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ source?: "mangadex" | "comick"; title?: string }>;
}

export default async function MangaDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { source, title } = await searchParams;

  try {
    const { manga, chapters } = await getMangaDetails(id, source || "mangadex", title);

    const countryBadge = {
      kr: { label: "MANHWA", bg: "bg-purple-950/90 text-purple-300 border-purple-700/60" },
      cn: { label: "MANHUA", bg: "bg-amber-950/90 text-amber-300 border-amber-700/60" },
      jp: { label: "MANGA", bg: "bg-rose-950/90 text-rose-300 border-rose-700/60" },
    }[manga.country || "kr"] || {
      label: "COMIC",
      bg: "bg-zinc-800 text-zinc-300 border-zinc-700",
    };

    return (
      <div className="min-h-screen pb-24 sm:pb-16">
        {/* Full-bleed blurred cover backdrop */}
        <div className="relative h-72 sm:h-96 w-full overflow-hidden bg-zinc-950">
          <img
            src={manga.coverUrl}
            alt={manga.title}
            className="h-full w-full object-cover blur-3xl opacity-20 scale-125"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/70 to-zinc-950/30" />
        </div>

        {/* Main Content Area */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 -mt-52 sm:-mt-64 relative z-10">
          {/* Back Button */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white mb-6 bg-zinc-900/90 backdrop-blur-xl px-4 py-2 rounded-xl border border-zinc-800 shadow-lg hover:border-zinc-700 transition"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Explore</span>
          </Link>

          {/* Header Card */}
          <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
            {/* Poster Card */}
            <div className="w-52 sm:w-64 flex-shrink-0 mx-auto md:mx-0 overflow-hidden rounded-3xl border-2 border-white/10 bg-zinc-900 shadow-2xl shadow-indigo-500/10">
              <img
                src={manga.coverUrl}
                alt={manga.title}
                className="h-full w-full object-cover aspect-[3/4]"
              />
            </div>

            {/* Info Section */}
            <div className="flex-1 flex flex-col text-center md:text-left justify-end">
              {/* Badges */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-3">
                <span
                  className={`rounded-lg border px-2.5 py-1 text-xs font-black tracking-wider uppercase ${countryBadge.bg}`}
                >
                  {countryBadge.label}
                </span>

                {manga.status && (
                  <span className="rounded-lg bg-zinc-900/90 border border-zinc-800 px-2.5 py-1 text-xs font-bold text-zinc-300 capitalize">
                    {manga.status}
                  </span>
                )}

                {manga.rating && (
                  <span className="flex items-center gap-1 rounded-lg bg-amber-950/60 border border-amber-800/50 px-2.5 py-1 text-xs font-bold text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                    {manga.rating}
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                {manga.title}
              </h1>

              {/* Quick Meta Row */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs font-medium text-zinc-400 mt-4">
                {manga.author && (
                  <span className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-zinc-500" />
                    <span className="text-zinc-200">{manga.author}</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-zinc-500" />
                  <span className="text-zinc-200">{chapters.length} Chapters</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                  <span className="text-zinc-400 capitalize">{manga.source}</span>
                </span>
              </div>

              {/* Genres Pills */}
              {manga.genres && manga.genres.length > 0 && (
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-4">
                  {manga.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full bg-zinc-900/80 border border-zinc-800 px-3 py-1 text-[11px] font-semibold text-zinc-300"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Client Section (Action Buttons, Description, Chapter Table) */}
          <MangaDetailClient manga={manga} chapters={chapters} />
        </div>
      </div>
    );
  } catch (err) {
    if (err instanceof MangaDexRateLimitError) {
      return (
        <RateLimitNotice
          retryAfterSeconds={err.retryAfterSeconds}
          retryHref={`/manga/${id}${source ? `?source=${source}` : ""}`}
          backHref="/"
          backLabel="Back to Explore"
        />
      );
    }
    console.error("Failed to load manga details", err);
    notFound();
  }
}
