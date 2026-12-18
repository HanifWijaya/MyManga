"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Bookmark, History, Search, Compass, X } from "lucide-react";
import { useState } from "react";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Hide on reader page for total immersion
  if (pathname.startsWith("/read/")) {
    return null;
  }

  return (
    <>
      {/* Top Desktop & Mobile Header */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand Logo with Ambient Glow */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-500 shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-black tracking-tight text-white leading-none">
                Personal<span className="text-indigo-400">Manga</span>
              </span>
              <span className="text-[10px] text-zinc-500 font-medium">Reader</span>
            </div>
          </Link>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:block">
            <div className="relative group">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500 group-focus-within:text-indigo-400 transition-colors" />
              <input
                type="text"
                placeholder="Search Manga, Manhwa, Manhua..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 py-2 pl-10 pr-9 text-xs text-zinc-100 placeholder-zinc-500 focus:border-indigo-500/80 focus:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all shadow-inner"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </form>

          {/* Desktop Navigation Links */}
          <nav className="hidden sm:flex items-center gap-1.5">
            <Link
              href="/"
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                pathname === "/"
                  ? "bg-zinc-800/90 text-white shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>Explore</span>
            </Link>
            <Link
              href="/bookmarks"
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                pathname === "/bookmarks"
                  ? "bg-zinc-800/90 text-white shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              <Bookmark className="h-4 w-4" />
              <span>Library</span>
            </Link>
            <Link
              href="/history"
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                pathname === "/history"
                  ? "bg-zinc-800/90 text-white shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              <History className="h-4 w-4" />
              <span>History</span>
            </Link>
          </nav>
        </div>

        {/* Mobile Search Bar Row */}
        <div className="border-t border-zinc-800/60 px-4 py-2 sm:hidden bg-zinc-950/60">
          <form onSubmit={handleSearch}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                placeholder="Search titles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </form>
        </div>
      </header>

      {/* Floating Bottom Navigation Bar on Mobile */}
      <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden border-t border-zinc-800 bg-zinc-950/90 backdrop-blur-xl px-6 py-2">
        <div className="flex items-center justify-around">
          <Link
            href="/"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] font-medium transition ${
              pathname === "/" ? "text-indigo-400 font-bold" : "text-zinc-500"
            }`}
          >
            <Compass className="h-5 w-5" />
            <span>Explore</span>
          </Link>
          <Link
            href="/bookmarks"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] font-medium transition ${
              pathname === "/bookmarks" ? "text-indigo-400 font-bold" : "text-zinc-500"
            }`}
          >
            <Bookmark className="h-5 w-5" />
            <span>Saved</span>
          </Link>
          <Link
            href="/history"
            className={`flex flex-col items-center gap-1 py-1 text-[11px] font-medium transition ${
              pathname === "/history" ? "text-indigo-400 font-bold" : "text-zinc-500"
            }`}
          >
            <History className="h-5 w-5" />
            <span>History</span>
          </Link>
        </div>
      </div>
    </>
  );
}
