"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getBookmarks, toggleBookmark } from "@/lib/storage";
import { BookmarkItem } from "@/lib/types";
import { Bookmark, Trash2, BookOpen } from "lucide-react";

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);

  useEffect(() => {
    setBookmarks(getBookmarks());
  }, []);

  const handleRemove = (mangaId: string, title: string, coverUrl: string, source: "mangadex" | "comick") => {
    toggleBookmark({ mangaId, title, coverUrl, source });
    setBookmarks(getBookmarks());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Bookmark className="h-6 w-6 text-indigo-400" />
            My Saved Library
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            {bookmarks.length} titles saved in your personal library
          </p>
        </div>
      </div>

      {bookmarks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/40 p-12 text-center">
          <BookOpen className="h-12 w-12 text-zinc-600 mb-3" />
          <h3 className="text-base font-semibold text-zinc-300">
            Your library is empty
          </h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm">
            Save your favorite Manga, Manhwa, and Manhua to quickly access them here.
          </p>
          <Link
            href="/"
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition"
          >
            Explore Titles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {bookmarks.map((item) => (
            <div
              key={item.mangaId}
              className="group relative flex flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-zinc-900/60 hover:border-zinc-700 transition"
            >
              <Link
                href={`/manga/${item.mangaId}?source=${item.source}`}
                className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-950"
              >
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </Link>

              <div className="flex flex-1 flex-col p-3">
                <Link
                  href={`/manga/${item.mangaId}?source=${item.source}`}
                  className="line-clamp-2 text-sm font-semibold text-zinc-100 hover:text-indigo-400 transition"
                >
                  {item.title}
                </Link>

                <div className="mt-auto pt-3 flex items-center justify-between">
                  <span className="text-[10px] text-zinc-500 capitalize">
                    {item.source}
                  </span>
                  <button
                    onClick={() =>
                      handleRemove(item.mangaId, item.title, item.coverUrl, item.source)
                    }
                    className="p-1 rounded text-zinc-500 hover:text-rose-400 transition"
                    title="Remove from Library"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
