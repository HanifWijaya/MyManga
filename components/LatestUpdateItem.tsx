import Link from "next/link";
import { MangaItem } from "@/lib/types";
import { Clock, Star, Flame } from "lucide-react";

interface Props {
  manga: MangaItem;
}

export default function LatestUpdateItem({ manga }: Props) {
  const countryBadge = {
    kr: { label: "MANHWA", bg: "bg-purple-950/90 text-purple-300 border-purple-800/60" },
    cn: { label: "MANHUA", bg: "bg-amber-950/90 text-amber-300 border-amber-800/60" },
    jp: { label: "MANGA", bg: "bg-rose-950/90 text-rose-300 border-rose-800/60" },
  }[manga.country || "kr"] || {
    label: "COMIC",
    bg: "bg-zinc-800 text-zinc-300 border-zinc-700",
  };

  // Generate 2 chapter numbers based on lastChapter or fallback
  const lastNum = parseFloat(manga.lastChapter || "1") || 1;
  const ch1 = manga.lastChapter || String(lastNum);
  const ch2 = lastNum > 1 ? String(lastNum - 1) : null;

  return (
    <div className="group flex gap-3.5 p-3 rounded-2xl border border-zinc-800/70 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all duration-200">
      {/* Cover Poster Thumbnail */}
      <Link
        href={`/manga/${manga.id}?source=${manga.source}&title=${encodeURIComponent(manga.title)}`}
        className="relative h-28 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-950 border border-zinc-800/80"
      >
        <img
          src={manga.coverUrl}
          alt={manga.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Country badge corner */}
        <div className="absolute left-1.5 top-1.5">
          <span
            className={`rounded px-1.5 py-0.5 text-[9px] font-black tracking-wider uppercase border backdrop-blur-md ${countryBadge.bg}`}
          >
            {countryBadge.label}
          </span>
        </div>
      </Link>

      {/* Title & Chapter Actions */}
      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div>
          {/* Title */}
          <Link
            href={`/manga/${manga.id}?source=${manga.source}&title=${encodeURIComponent(manga.title)}`}
            className="text-sm font-bold text-zinc-100 hover:text-indigo-400 transition-colors line-clamp-1 leading-snug block"
          >
            {manga.title}
          </Link>

          {/* Subtitle / Genres */}
          <div className="flex items-center gap-2 mt-1">
            {manga.rating && (
              <span className="flex items-center gap-0.5 text-[11px] font-semibold text-amber-300">
                <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                {manga.rating}
              </span>
            )}
            {manga.genres && manga.genres.length > 0 && (
              <span className="text-[11px] text-zinc-400 truncate">
                {manga.genres.slice(0, 2).join(" • ")}
              </span>
            )}
          </div>
        </div>

        {/* Chapters Buttons (Direct Jump to Chapter) */}
        <div className="space-y-1.5 mt-2">
          {/* Latest Chapter 1 */}
          <Link
            href={`/manga/${manga.id}?source=${manga.source}&title=${encodeURIComponent(manga.title)}`}
            className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-zinc-950/80 border border-zinc-800 hover:border-indigo-500/50 hover:bg-zinc-800/80 transition group/btn"
          >
            <span className="text-xs font-bold text-zinc-200 group-hover/btn:text-indigo-400 transition-colors">
              Chapter {ch1}
            </span>
            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
              <Flame className="h-3 w-3 fill-emerald-400/20" />
              New
            </span>
          </Link>

          {/* Chapter 2 */}
          {ch2 && (
            <Link
              href={`/manga/${manga.id}?source=${manga.source}&title=${encodeURIComponent(manga.title)}`}
              className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-zinc-950/50 border border-zinc-800/60 hover:border-zinc-700 hover:bg-zinc-800/60 transition group/btn"
            >
              <span className="text-xs font-semibold text-zinc-400 group-hover/btn:text-zinc-200 transition-colors">
                Chapter {ch2}
              </span>
              <span className="flex items-center gap-1 text-[10px] text-zinc-500">
                <Clock className="h-2.5 w-2.5" />
                1d ago
              </span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
