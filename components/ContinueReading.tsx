"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getReadingHistory } from "@/lib/storage";
import { ReadingHistoryItem } from "@/lib/types";
import { BookOpen, ChevronRight, Play } from "lucide-react";

export default function ContinueReading() {
  const [history, setHistory] = useState<ReadingHistoryItem[]>([]);

  useEffect(() => {
    setHistory(getReadingHistory().slice(0, 4));
  }, []);

  if (history.length === 0) return null;

  return (
    <section className="mb-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-950 border border-indigo-700/50">
            <BookOpen className="h-4 w-4 text-indigo-400" />
          </span>
          Continue Reading
        </h2>
        <Link
          href="/history"
          className="flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
        >
          View all <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {history.map((item) => (
          <Link
            key={item.mangaId}
            href={`/read/${item.mangaId}/${item.lastChapterId}?source=${item.source}&page=${item.lastPage}`}
            prefetch={false}
            className="group relative flex items-center gap-3.5 p-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 hover:border-indigo-500/50 hover:bg-zinc-900/90 transition-all duration-200 hover:shadow-xl hover:shadow-indigo-500/10"
          >
            {/* Thumbnail Poster */}
            <div className="relative h-20 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-zinc-950 border border-zinc-800">
              <img
                src={item.coverUrl}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/30 group-hover:bg-transparent transition-colors flex items-center justify-center">
                <Play className="h-4 w-4 text-white opacity-0 group-hover:opacity-100 transition-opacity fill-white" />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-zinc-100 truncate group-hover:text-indigo-400 transition-colors">
                {item.title}
              </h4>
              <p className="text-xs text-indigo-400 font-semibold mt-1">
                Chapter {item.lastChapterNumber || "..."}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[11px] text-zinc-500 font-medium">
                  Page {item.lastPage + 1}
                </span>
                <span className="h-1 w-1 rounded-full bg-zinc-700" />
                <span className="text-[10px] text-indigo-400/80 font-semibold uppercase">
                  Resume
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
