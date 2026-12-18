import Link from "next/link";
import { MangaItem } from "@/lib/types";
import { Trophy, Tag, Star } from "lucide-react";

interface Props {
  rankings: MangaItem[];
}

const POPULAR_GENRES = [
  "Action",
  "Fantasy",
  "Romance",
  "Isekai",
  "Martial Arts",
  "Comedy",
  "Adventure",
  "Drama",
  "Sci-Fi",
  "Supernatural",
  "Reincarnation",
  "Mystery",
];

export default function TopRankingsSidebar({ rankings }: Props) {
  const top10 = rankings.slice(0, 8);

  const getRankBadge = (index: number) => {
    if (index === 0) {
      return "bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black shadow-lg shadow-amber-500/20";
    }
    if (index === 1) {
      return "bg-gradient-to-r from-slate-300 to-zinc-400 text-black font-black shadow-lg shadow-slate-400/20";
    }
    if (index === 2) {
      return "bg-gradient-to-r from-amber-700 to-orange-600 text-white font-black shadow-lg shadow-orange-700/20";
    }
    return "bg-zinc-800 text-zinc-400 font-bold border border-zinc-700/50";
  };

  return (
    <aside className="w-full space-y-8">
      {/* Top Rankings Card */}
      <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-md shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3.5 mb-4">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-950/80 border border-amber-700/50">
              <Trophy className="h-4 w-4 text-amber-400" />
            </span>
            <span>Top Rankings</span>
          </h3>
          <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
            Most Read
          </span>
        </div>

        {/* Rankings List */}
        <div className="space-y-3">
          {top10.map((item, idx) => (
            <Link
              key={item.id}
              href={`/manga/${item.id}?source=${item.source}&title=${encodeURIComponent(item.title)}`}
              className="group flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-800/60 transition-all duration-200"
            >
              {/* Rank Number */}
              <div
                className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg text-xs ${getRankBadge(
                  idx
                )}`}
              >
                {idx + 1}
              </div>

              {/* Thumbnail */}
              <div className="h-12 w-9 flex-shrink-0 overflow-hidden rounded-lg bg-zinc-950 border border-zinc-800">
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-zinc-200 truncate group-hover:text-indigo-400 transition-colors">
                  {item.title}
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  {item.rating && (
                    <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                      <Star className="h-2.5 w-2.5 fill-amber-300" />
                      {item.rating}
                    </span>
                  )}
                  {item.lastChapter && (
                    <span className="text-[10px] text-zinc-500 font-medium">
                      Ch. {item.lastChapter}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Popular Genres / Tag Cloud Card */}
      <div className="rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-5 backdrop-blur-md shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3.5 mb-4">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-950/80 border border-indigo-700/50">
              <Tag className="h-4 w-4 text-indigo-400" />
            </span>
            <span>Popular Genres</span>
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {POPULAR_GENRES.map((genre) => (
            <Link
              key={genre}
              href={`/?q=${encodeURIComponent(genre)}`}
              className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:border-indigo-500/60 hover:bg-zinc-800 hover:text-white transition-all shadow-sm"
            >
              {genre}
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
}
