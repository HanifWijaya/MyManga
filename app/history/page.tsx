"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getReadingHistory } from "@/lib/storage";
import { ReadingHistoryItem } from "@/lib/types";
import { History, Trash2, BookOpen, ChevronRight } from "lucide-react";

export default function HistoryPage() {
  const [history, setHistory] = useState<ReadingHistoryItem[]>([]);

  useEffect(() => {
    setHistory(getReadingHistory());
  }, []);

  const handleClearHistory = () => {
    if (confirm("Clear all reading history?")) {
      localStorage.removeItem("personal_manga_history");
      setHistory([]);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <History className="h-6 w-6 text-indigo-400" />
            Reading History
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Pick up right where you left off
          </p>
        </div>

        {history.length > 0 && (
          <button
            onClick={handleClearHistory}
            className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-950/30 border border-rose-900/50 px-3 py-1.5 rounded-lg transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/40 p-12 text-center">
          <BookOpen className="h-12 w-12 text-zinc-600 mb-3" />
          <h3 className="text-base font-semibold text-zinc-300">
            No reading history yet
          </h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm">
            Chapters you read will automatically appear here with your saved page.
          </p>
          <Link
            href="/"
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition"
          >
            Explore Titles
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.mangaId}
              className="flex items-center gap-4 p-3 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 transition"
            >
              <div className="h-20 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-zinc-950">
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-zinc-100 truncate">
                  {item.title}
                </h3>
                <p className="text-xs font-medium text-indigo-400 mt-1">
                  Last read: Chapter {item.lastChapterNumber} (Page {item.lastPage + 1})
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  {new Date(item.updatedAt).toLocaleDateString()} at{" "}
                  {new Date(item.updatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              <Link
                href={`/read/${item.mangaId}/${item.lastChapterId}?source=${item.source}&page=${item.lastPage}`}
                prefetch={false}
                className="flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/20 transition flex-shrink-0"
              >
                <span>Resume</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
