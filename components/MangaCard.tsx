import Link from "next/link";
import { MangaItem } from "@/lib/types";
import { Star } from "lucide-react";

interface MangaCardProps {
  manga: MangaItem;
}

export default function MangaCard({ manga }: MangaCardProps) {
  const countryBadge = {
    kr: {
      label: "MANHWA",
      bg: "bg-purple-950/80 text-purple-300 border-purple-700/60 shadow-purple-500/10",
    },
    cn: {
      label: "MANHUA",
      bg: "bg-amber-950/80 text-amber-300 border-amber-700/60 shadow-amber-500/10",
    },
    jp: {
      label: "MANGA",
      bg: "bg-rose-950/80 text-rose-300 border-rose-700/60 shadow-rose-500/10",
    },
  }[manga.country || "kr"] || {
    label: "COMIC",
    bg: "bg-zinc-800 text-zinc-300 border-zinc-700",
  };

  return (
    <Link
      href={`/manga/${manga.id}?source=${manga.source}&title=${encodeURIComponent(manga.title)}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-500/10"
    >
      {/* Poster Container */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-950 rounded-t-2xl">
        <img
          src={manga.coverUrl}
          alt={manga.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Gradient Shadow Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-black/30" />

        {/* Top Badges */}
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase backdrop-blur-md shadow-sm ${countryBadge.bg}`}
          >
            {countryBadge.label}
          </span>
        </div>

        {/* Rating Badge */}
        {manga.rating && (
          <div className="absolute right-2.5 top-2.5">
            <span className="flex items-center gap-1 rounded-md bg-black/70 border border-white/10 px-1.5 py-0.5 text-[11px] font-bold text-amber-300 backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {manga.rating}
            </span>
          </div>
        )}

        {/* Latest Chapter Banner (Bottom of Poster) */}
        {manga.lastChapter && (
          <div className="absolute bottom-2 left-2.5">
            <span className="flex items-center gap-1.5 rounded-md bg-zinc-900/90 border border-zinc-700/60 px-2 py-0.5 text-[11px] font-semibold text-zinc-200 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Ch. {manga.lastChapter}
            </span>
          </div>
        )}
      </div>

      {/* Info Section */}
      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-2 text-xs sm:text-sm font-bold text-zinc-100 group-hover:text-indigo-400 transition-colors leading-snug">
          {manga.title}
        </h3>
        {manga.author && (
          <p className="mt-1 line-clamp-1 text-[11px] font-medium text-zinc-400">
            {manga.author}
          </p>
        )}
      </div>
    </Link>
  );
}
