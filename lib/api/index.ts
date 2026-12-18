import { MangaItem, ChapterItem, ChapterPages } from "../types";
import {
  searchMangaDex,
  fetchMangaDexCatalog,
  getLatestMangaUpdates,
  getMangaDexDetails,
  getMangaDexChapterPages,
  MangaDexRateLimitError,
  MangaDexExternalChapterError,
  FetchMangaOptions,
  CatalogResult,
} from "./mangadex";
import { searchComick } from "./comick";

export { MangaDexRateLimitError, MangaDexExternalChapterError };

export async function getMangaCatalog(options: FetchMangaOptions = {}): Promise<CatalogResult> {
  return fetchMangaDexCatalog(options);
}

export async function getLatestUpdates(limit = 16): Promise<MangaItem[]> {
  return getLatestMangaUpdates(limit);
}

export async function searchManga(
  query: string,
  options: { type?: "all" | "jp" | "kr" | "cn"; page?: number; limit?: number } = {}
): Promise<MangaItem[]> {
  if (!query.trim()) return [];

  const limit = options.limit || 24;
  const page = options.page || 1;

  // Search MangaDex (comprehensive database of Japanese manga + translated works)
  const [mdResults, comickResults] = await Promise.allSettled([
    searchMangaDex(query, limit, page),
    searchComick(query, 12),
  ]);

  const mdList = mdResults.status === "fulfilled" ? mdResults.value : [];
  const comickList = comickResults.status === "fulfilled" ? comickResults.value : [];

  // Filter by country if specified
  const filterType = (items: MangaItem[]) => {
    if (!options.type || options.type === "all") return items;
    return items.filter((i) => i.country === options.type);
  };

  const filteredMd = filterType(mdList);
  const filteredComick = filterType(comickList);

  // Combine and deduplicate
  const seenTitles = new Set<string>();
  const merged: MangaItem[] = [];

  for (const item of [...filteredMd, ...filteredComick]) {
    const norm = item.title.toLowerCase().trim();
    if (!seenTitles.has(norm)) {
      seenTitles.add(norm);
      merged.push(item);
    }
  }

  return merged;
}

export async function getTrendingManga(): Promise<MangaItem[]> {
  const result = await fetchMangaDexCatalog({
    type: "all",
    sort: "popular",
    limit: 24,
  });
  return result.items;
}

export async function getMangaDetails(
  id: string,
  source: "mangadex" | "comick" = "mangadex",
  titleHint?: string
): Promise<{ manga: MangaItem; chapters: ChapterItem[] }> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

  // If already a valid MangaDex UUID, query directly
  if (isUuid) {
    return getMangaDexDetails(id);
  }

  // If it's a Comick hid or slug, resolve via title search in MangaDex
  if (titleHint) {
    try {
      const results = await searchMangaDex(titleHint, 3);
      if (results.length > 0) {
        return getMangaDexDetails(results[0].id);
      }
    } catch {
      // fallback
    }
  }

  return getMangaDexDetails(id);
}

export async function getChapterPages(
  chapterId: string,
  mangaId: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _source: "mangadex" | "comick" = "mangadex"
): Promise<ChapterPages> {
  return getMangaDexChapterPages(chapterId, mangaId);
}
