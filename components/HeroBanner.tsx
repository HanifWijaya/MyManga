"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MangaItem } from "@/lib/types";
import { BookOpen, Sparkles, ChevronLeft, ChevronRight, Star } from "lucide-react";

interface HeroBannerProps {
  featured: MangaItem[];
}

export default function HeroBanner({ featured }: HeroBannerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto rotate slides every 6 seconds
  useEffect(() => {
    if (featured.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featured.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [featured.length]);

  if (!featured || featured.length === 0) return null;

  const current = featured[currentIndex];

  const countryLabel = {
    kr: "MANHWA",
    cn: "MANHUA",
    jp: "MANGA",
  }[current.country || "kr"] || "COMIC";

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-zinc-800/80 bg-zinc-950 shadow-2xl mb-10 group">
      {/* Background Poster Blur & Gradient */}
      <div className="absolute inset-0 z-0">
        <img
          src={current.coverUrl}
          alt={current.title}
          className="h-full w-full object-cover object-center blur-2xl opacity-25 scale-110 transition-all duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
      </div>

      {/* Slide Content */}
      <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 p-6 sm:p-10 min-h-[340px] sm:min-h-[380px]">
        {/* Left: Text Info */}
        <div className="flex-1 flex flex-col justify-center text-left">
          {/* Badge Row */}
          <div className="flex items-center gap-2 mb-3">
            <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-md shadow-indigo-500/20">
              <Sparkles className="h-3 w-3" />
              Featured {countryLabel}
            </span>
            {current.rating && (
              <span className="flex items-center gap-1 rounded-full bg-zinc-900/90 border border-zinc-700/60 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                <Star className="h-3 w-3 fill-amber-300" />
                {current.rating}
              </span>
            )}
            {current.lastChapter && (
              <span className="rounded-full bg-zinc-900/80 border border-zinc-800 px-2.5 py-0.5 text-xs text-zinc-300">
                Ch. {current.lastChapter}
              </span>
            )}
          </div>

          {/* Title */}
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white line-clamp-2 leading-tight">
            {current.title}
          </h2>

          {/* Description */}
          {current.description && (
            <p className="mt-3 text-xs sm:text-sm text-zinc-300 line-clamp-3 max-w-2xl leading-relaxed">
              {current.description}
            </p>
          )}

          {/* CTAs */}
          <div className="flex items-center gap-3 mt-6">
            <Link
              href={`/manga/${current.id}?source=${current.source}&title=${encodeURIComponent(current.title)}`}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 hover:brightness-110 active:scale-95 transition"
            >
              <BookOpen className="h-4 w-4" />
              <span>Read Now</span>
            </Link>
            <Link
              href={`/manga/${current.id}?source=${current.source}&title=${encodeURIComponent(current.title)}`}
              className="rounded-xl border border-zinc-700/80 bg-zinc-900/80 px-5 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 hover:text-white transition"
            >
              Details
            </Link>
          </div>
        </div>

        {/* Right: Floating Poster Card */}
        <div className="hidden md:block w-48 lg:w-56 flex-shrink-0">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 border-white/10 shadow-2xl shadow-indigo-500/20 transform rotate-1 group-hover:rotate-0 transition-transform duration-300">
            <img
              src={current.coverUrl}
              alt={current.title}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Navigation Controls (Bottom Right) */}
      <div className="absolute right-4 bottom-4 z-20 flex items-center gap-2">
        <button
          onClick={() =>
            setCurrentIndex((prev) => (prev - 1 + featured.length) % featured.length)
          }
          className="rounded-full bg-zinc-900/80 border border-zinc-800 p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition backdrop-blur-md"
          title="Previous slide"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Dots */}
        <div className="flex items-center gap-1.5 px-2">
          {featured.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentIndex ? "w-6 bg-indigo-500" : "w-1.5 bg-zinc-700"
              }`}
            />
          ))}
        </div>

        <button
          onClick={() => setCurrentIndex((prev) => (prev + 1) % featured.length)}
          className="rounded-full bg-zinc-900/80 border border-zinc-800 p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition backdrop-blur-md"
          title="Next slide"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
