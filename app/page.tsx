import { searchManga, getMangaCatalog, getLatestUpdates } from "@/lib/api";
import MangaCard from "@/components/MangaCard";
import LatestUpdateItem from "@/components/LatestUpdateItem";
import TopRankingsSidebar from "@/components/TopRankingsSidebar";
import ContinueReading from "@/components/ContinueReading";
import HeroBanner from "@/components/HeroBanner";
import {
  Compass,
  Flame,
  Search,
  Sparkles,
  Zap,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Clock,
  Star,
  Layers,
} from "lucide-react";
import Link from "next/link";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    type?: "all" | "jp" | "kr" | "cn";
    sort?: "popular" | "latest" | "rating";
    genre?: string;
    page?: string;
  }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = params.q?.trim();
  const selectedType = params.type || "all";
  const selectedSort = params.sort || "popular";
  const selectedGenre = params.genre;
  const currentPage = parseInt(params.page || "1", 10) || 1;

  // If user searched for something
  if (query) {
    const searchItems = await searchManga(query, {
      type: selectedType,
      page: currentPage,
      limit: 24,
    });

    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 pb-24 sm:pb-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <Search className="h-5 w-5 text-indigo-400" />
              Search results for &quot;<span className="text-indigo-300">{query}</span>&quot;
            </h1>
            <p className="text-xs text-zinc-400 mt-1 font-medium">
              Found {searchItems.length} titles matching your keyword
            </p>
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {[
              { id: "all", label: "All Titles" },
              { id: "jp", label: "Manga (JP)" },
              { id: "kr", label: "Manhwa (KR)" },
              { id: "cn", label: "Manhua (CN)" },
            ].map((tab) => {
              const isActive = selectedType === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={`/?q=${encodeURIComponent(query)}&type=${tab.id}`}
                  className={`rounded-full px-3.5 py-1.5 font-bold transition-all ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                      : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </div>

        {searchItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-zinc-800/80 bg-zinc-900/40 p-12 text-center">
            <Compass className="h-12 w-12 text-zinc-600 mb-3" />
            <h3 className="text-base font-bold text-zinc-300">No titles found</h3>
            <p className="text-xs text-zinc-500 mt-1">Try another keyword or reset filters.</p>
            <Link
              href="/"
              className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
            >
              Back to Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-4.5">
            {searchItems.map((manga) => (
              <MangaCard key={`${manga.source}-${manga.id}`} manga={manga} />
            ))}
          </div>
        )}
      </div>
    );
  }

  // Fetch Rich Catalog with specific language, sort, and pagination
  const [catalogData, latestUpdates] = await Promise.all([
    getMangaCatalog({
      type: selectedType,
      sort: selectedSort,
      genre: selectedGenre,
      page: currentPage,
      limit: 24,
    }),
    getLatestUpdates(12),
  ]);

  const items = catalogData.items;
  const totalPages = Math.min(catalogData.totalPages || 1, 100);

  // Featured top titles for Hero Carousel on Page 1
  const featured = currentPage === 1 && selectedType === "all" ? items.slice(0, 4) : [];

  // Helper to build URL with query params
  const buildCatalogUrl = (params: {
    type?: string;
    sort?: string;
    genre?: string;
    page?: number;
  }) => {
    const q = new URLSearchParams();
    const t = params.type !== undefined ? params.type : selectedType;
    const s = params.sort !== undefined ? params.sort : selectedSort;
    const g = params.genre !== undefined ? params.genre : selectedGenre;
    const p = params.page !== undefined ? params.page : currentPage;

    if (t && t !== "all") q.set("type", t);
    if (s && s !== "popular") q.set("sort", s);
    if (g) q.set("genre", g);
    if (p && p > 1) q.set("page", String(p));

    const qs = q.toString();
    return qs ? `/?${qs}` : "/";
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 pb-24 sm:pb-16">
      {/* Featured Spotlight Banner (Page 1 Home view only) */}
      {featured.length > 0 && <HeroBanner featured={featured} />}

      {/* Continue reading section */}
      {currentPage === 1 && <ContinueReading />}

      {/* Main Catalog Section */}
      <div className="space-y-10">
        {/* Type Filter Tabs (Manga, Manhwa, Manhua) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {[
              { id: "all", label: "All Comics", icon: Layers },
              { id: "jp", label: "Japanese Manga (38k+)", icon: Flame },
              { id: "kr", label: "Korean Manhwa", icon: Sparkles },
              { id: "cn", label: "Chinese Manhua", icon: Compass },
            ].map((tab) => {
              const isActive = selectedType === tab.id;
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.id}
                  href={buildCatalogUrl({ type: tab.id, page: 1 })}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 font-bold whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-600/30 scale-105"
                      : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Sort Dropdown / Toggle */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500 font-semibold hidden sm:inline">Sort:</span>
            {[
              { id: "popular", label: "Most Popular", icon: TrendingUp },
              { id: "latest", label: "Recently Updated", icon: Clock },
              { id: "rating", label: "Top Rated", icon: Star },
            ].map((sortTab) => {
              const isActive = selectedSort === sortTab.id;
              const SortIcon = sortTab.icon;
              return (
                <Link
                  key={sortTab.id}
                  href={buildCatalogUrl({ sort: sortTab.id, page: 1 })}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                    isActive
                      ? "bg-zinc-800 border-zinc-600 text-white shadow-sm"
                      : "bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  }`}
                >
                  <SortIcon className="h-3 w-3 text-indigo-400" />
                  <span>{sortTab.label}</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Catalog Grid View */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-950 border border-indigo-700/50">
                <Compass className="h-4 w-4 text-indigo-400" />
              </span>
              <span>
                {selectedType === "jp"
                  ? "Japanese Manga Catalog"
                  : selectedType === "kr"
                  ? "Korean Manhwa Catalog"
                  : selectedType === "cn"
                  ? "Chinese Manhua Catalog"
                  : "All Popular Series"}
              </span>
              <span className="text-xs font-semibold text-zinc-500 ml-2">
                (Page {currentPage} of {totalPages})
              </span>
            </h2>
          </div>

          {items.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 rounded-3xl border border-zinc-800 bg-zinc-900/40">
              No titles available under this filter. Try resetting.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-4.5">
              {items.map((manga) => (
                <MangaCard key={`cat-${manga.source}-${manga.id}`} manga={manga} />
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          <div className="flex items-center justify-center gap-3 mt-10">
            {currentPage > 1 ? (
              <Link
                href={buildCatalogUrl({ page: currentPage - 1 })}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-700 bg-zinc-800 text-xs font-bold text-zinc-200 hover:bg-zinc-700 transition"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous Page</span>
              </Link>
            ) : (
              <button
                disabled
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-800/40 bg-zinc-900/40 text-xs font-bold text-zinc-600 cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous Page</span>
              </button>
            )}

            <span className="text-xs font-bold text-zinc-400 bg-zinc-900 border border-zinc-800 px-3 py-2 rounded-xl">
              Page {currentPage} / {totalPages}
            </span>

            {currentPage < totalPages ? (
              <Link
                href={buildCatalogUrl({ page: currentPage + 1 })}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-500 shadow-md shadow-indigo-600/20 transition"
              >
                <span>Next Page</span>
                <ChevronRight className="h-4 w-4" />
              </Link>
            ) : (
              <button
                disabled
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-zinc-800/40 bg-zinc-900/40 text-xs font-bold text-zinc-600 cursor-not-allowed"
              >
                <span>Next Page</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Section 2: Two-Column Split Layout (Latest Chapter Updates + Top Rankings Sidebar) */}
        {currentPage === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start pt-6 border-t border-zinc-800/80">
            {/* Left Column (2 Cols): Latest Chapter Updates */}
            <section className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
                <h2 className="flex items-center gap-2.5 text-lg sm:text-xl font-black text-white">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-950/80 border border-emerald-700/50">
                    <Zap className="h-4 w-4 text-emerald-400" />
                  </span>
                  <span>Recently Updated Chapters</span>
                </h2>
                <span className="text-xs font-semibold text-zinc-400">
                  English scans
                </span>
              </div>

              {/* 2-column cards of Latest Updates with direct chapter buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {latestUpdates.map((manga) => (
                  <LatestUpdateItem key={`latest-${manga.source}-${manga.id}`} manga={manga} />
                ))}
              </div>
            </section>

            {/* Right Column (1 Col): Top Rankings & Genres Sidebar */}
            <div className="lg:col-span-1">
              <TopRankingsSidebar rankings={items} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
