import { MangaItem, ChapterItem, ChapterPages } from "../types";
import https from "https";

const MD_DIRECT_IP = "45.129.229.1";
const MD_HOST = "api.mangadex.org";

// Rate-limit & cache tuning (at-home baseUrl stays valid for 15 min; cache 4 min safely)
const DETAILS_CACHE_TTL_MS = 3 * 60 * 1000;
const ATHOME_CACHE_TTL_MS = 4 * 60 * 1000;
const CATALOG_CACHE_TTL_MS = 2 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;
const FEED_PAGE_LIMIT = 500;
const MAX_FEED_CHAPTERS = 2000;
const MIN_REQUEST_INTERVAL_MS = 220; // ~4.5 req/s to stay safely under MangaDex's 5 req/s limit

let preferDirectMdIpUntil = 0;
let throttleChain: Promise<void> = Promise.resolve();
let lastRequestAt = 0;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const detailsCache = new Map<string, CacheEntry<{ manga: MangaItem; chapters: ChapterItem[] }>>();
const atHomeCache = new Map<string, CacheEntry<ChapterPages>>();
const catalogCache = new Map<string, CacheEntry<CatalogResult>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

export class MangaDexRateLimitError extends Error {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds = 30, message = "MangaDex API rate limit reached") {
    super(message);
    this.name = "MangaDexRateLimitError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class MangaDexExternalChapterError extends Error {
  public readonly externalUrl?: string;

  constructor(externalUrl?: string, message = "Chapter is hosted on an external platform") {
    super(message);
    this.name = "MangaDexExternalChapterError";
    this.externalUrl = externalUrl;
  }
}

export const GENRE_TAG_IDS: Record<string, string> = {
  Action: "391b0423-d847-456f-aff0-8b0cfc03066b",
  Adventure: "87cc87cd-a395-47af-b27a-93258283bbc6",
  Comedy: "4d32cc48-9f00-4cca-9b5a-a839f0764984",
  Drama: "b9af3a63-f058-46de-a9a0-e0c13906197a",
  Fantasy: "cdc58593-87dd-415e-bbc0-2ec27bf404cc",
  Horror: "cdad7e68-1419-41dd-bdce-27753074a640",
  Isekai: "ace04997-f6bd-436e-b261-779182193d3d",
  "Martial Arts": "799c202e-7daa-44eb-9cf7-8a3c0441531e",
  Mystery: "ee968100-4191-4968-93d3-f82d72be7e46",
  Romance: "423e2eae-a7a2-4a8b-ac03-a8351462d71d",
  "Sci-Fi": "256c8bd9-4904-4360-bf4f-508a76d67183",
  Supernatural: "eabc5b4c-6aff-42f3-b657-3e90cbd00b75",
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function scheduleThrottledSlot(): Promise<void> {
  const next = throttleChain.then(async () => {
    const now = Date.now();
    const waitMs = Math.max(0, lastRequestAt + MIN_REQUEST_INTERVAL_MS - now);
    if (waitMs > 0) {
      await sleep(waitMs);
    }
    lastRequestAt = Date.now();
  });
  throttleChain = next.catch(() => {});
  return next;
}

/**
 * Parses Retry-After or x-ratelimit-retry-after (supports both relative seconds and Unix epoch seconds).
 */
function parseRetryAfterSeconds(headers: Record<string, string | undefined>): number {
  const raw = headers["x-ratelimit-retry-after"] || headers["retry-after"];
  if (!raw) return 15;

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 15;

  // Unix timestamp values exceed 1e9 seconds; convert to delta from current time
  if (parsed > 1_000_000_000) {
    return Math.max(1, Math.ceil(parsed - Date.now() / 1000));
  }
  return Math.max(1, Math.ceil(parsed));
}

async function withCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  const existing = cache.get(key);
  if (existing && existing.expiresAt > Date.now()) {
    return existing.data;
  }

  const inflightKey = `${ttlMs}:${key}`;
  const pending = inFlightRequests.get(inflightKey) as Promise<T> | undefined;
  if (pending) return pending;

  const task = (async () => {
    try {
      const data = await loader();
      if (cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        if (oldestKey !== undefined) cache.delete(oldestKey);
      }
      cache.set(key, { data, expiresAt: Date.now() + ttlMs });
      return data;
    } finally {
      inFlightRequests.delete(inflightKey);
    }
  })();

  inFlightRequests.set(inflightKey, task);
  return task;
}

interface RawHttpResponse {
  status: number;
  headers: Record<string, string | undefined>;
  text: string;
}

async function rawMdGet(path: string): Promise<RawHttpResponse> {
  const url = `https://${MD_HOST}${path}`;

  if (Date.now() > preferDirectMdIpUntil) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "PersonalMangaReader/1.0",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });

      const text = await res.text();
      if (!text.trim().startsWith("<!DOCTYPE") && !text.trim().startsWith("<html")) {
        const normalizedHeaders: Record<string, string | undefined> = {};
        res.headers.forEach((v, k) => {
          normalizedHeaders[k.toLowerCase()] = v;
        });
        return { status: res.status, headers: normalizedHeaders, text };
      }
    } catch {
      // Standard fetch failed/blocked by ISP DNS; remember for 10 min and use SNI fallback
    }
    preferDirectMdIpUntil = Date.now() + 10 * 60 * 1000;
  }

  // Fallback: direct HTTPS with SNI to bypass Indonesian ISP DNS tampering
  return new Promise<RawHttpResponse>((resolve, reject) => {
    const req = https.request(
      {
        host: MD_DIRECT_IP,
        port: 443,
        path,
        method: "GET",
        servername: MD_HOST,
        rejectUnauthorized: false,
        headers: {
          Host: MD_HOST,
          "User-Agent": "PersonalMangaReader/1.0",
          Accept: "application/json",
        },
      },
      (res) => {
        let body = "";
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          const normalizedHeaders: Record<string, string | undefined> = {};
          for (const [k, v] of Object.entries(res.headers)) {
            normalizedHeaders[k.toLowerCase()] = Array.isArray(v) ? v[0] : v;
          }
          resolve({
            status: res.statusCode || 500,
            headers: normalizedHeaders,
            text: body,
          });
        });
      }
    );
    req.on("error", reject);
    req.setTimeout(7000, () => {
      req.destroy();
      reject(new Error("MangaDex request timeout"));
    });
    req.end();
  });
}

/**
 * Resilient requester with rate-limit throttling, 429 Retry-After backoff,
 * and direct SNI IP fallback for DNS-blocked environments.
 */
async function mdRequest<T>(path: string, attemptsLeft = 2): Promise<T> {
  await scheduleThrottledSlot();
  const res = await rawMdGet(path);

  if (res.status === 429) {
    const retryAfterSec = parseRetryAfterSeconds(res.headers);
    if (attemptsLeft > 1 && retryAfterSec <= 5) {
      await sleep(retryAfterSec * 1000 + 250);
      return mdRequest<T>(path, attemptsLeft - 1);
    }
    throw new MangaDexRateLimitError(retryAfterSec);
  }

  if (res.status < 200 || res.status >= 300) {
    throw new Error(`MangaDex API returned HTTP ${res.status} for ${path}`);
  }

  try {
    return JSON.parse(res.text) as T;
  } catch {
    throw new Error(`Failed to parse MangaDex response: ${res.text.slice(0, 100)}`);
  }
}

interface MangaDexManga {
  id: string;
  attributes: {
    title: Record<string, string>;
    altTitles?: Array<Record<string, string>>;
    description?: Record<string, string>;
    status?: string;
    originalLanguage?: string;
    tags?: Array<{ attributes: { name: Record<string, string> } }>;
    lastChapter?: string;
  };
  relationships?: Array<{
    id: string;
    type: string;
    attributes?: { fileName?: string; name?: string };
  }>;
}

function parseMangaDexItem(item: MangaDexManga): MangaItem {
  const titles = item.attributes.title || {};
  const title = titles.en || Object.values(titles)[0] || "Untitled";

  const descs = item.attributes.description || {};
  const description = descs.en || Object.values(descs)[0] || "";

  let coverFileName = "";
  let author = "";
  if (item.relationships) {
    for (const rel of item.relationships) {
      if (rel.type === "cover_art" && rel.attributes?.fileName) {
        coverFileName = rel.attributes.fileName;
      }
      if ((rel.type === "author" || rel.type === "artist") && rel.attributes?.name) {
        author = rel.attributes.name;
      }
    }
  }

  const rawCover = coverFileName
    ? `https://uploads.mangadex.org/covers/${item.id}/${coverFileName}.512.jpg`
    : `https://placehold.co/400x600/18181b/ffffff?text=${encodeURIComponent(title.slice(0, 15))}`;
  const fullCoverFallback = coverFileName
    ? `https://uploads.mangadex.org/covers/${item.id}/${coverFileName}`
    : undefined;

  const lang = item.attributes.originalLanguage || "ja";
  const country = lang === "ko" ? "kr" : lang === "zh" ? "cn" : "jp";

  const genres =
    item.attributes.tags
      ?.map((t) => t.attributes.name?.en)
      .filter((n): n is string => Boolean(n))
      .slice(0, 4) || [];

  return {
    id: item.id,
    title,
    coverUrl: fullCoverFallback
      ? `/api/proxy?url=${encodeURIComponent(rawCover)}&fallback=${encodeURIComponent(fullCoverFallback)}`
      : `/api/proxy?url=${encodeURIComponent(rawCover)}`,
    description,
    status: item.attributes.status,
    source: "mangadex",
    author,
    country,
    genres,
    lastChapter: item.attributes.lastChapter,
  };
}

export interface FetchMangaOptions {
  type?: "all" | "jp" | "kr" | "cn";
  sort?: "popular" | "latest" | "rating";
  genre?: string;
  page?: number;
  limit?: number;
}

export interface CatalogResult {
  items: MangaItem[];
  total: number;
  page: number;
  totalPages: number;
}

export async function fetchMangaDexCatalog(options: FetchMangaOptions = {}): Promise<CatalogResult> {
  const limit = options.limit || 24;
  const page = Math.max(1, options.page || 1);
  const offset = (page - 1) * limit;

  const params = new URLSearchParams();
  params.append("limit", String(limit));
  params.append("offset", String(offset));
  params.append("includes[]", "cover_art");
  params.append("includes[]", "author");
  params.append("availableTranslatedLanguage[]", "en");
  params.append("contentRating[]", "safe");
  params.append("contentRating[]", "suggestive");

  if (options.type === "jp") {
    params.append("originalLanguage[]", "ja");
  } else if (options.type === "kr") {
    params.append("originalLanguage[]", "ko");
  } else if (options.type === "cn") {
    params.append("originalLanguage[]", "zh");
  }

  if (options.sort === "latest") {
    params.append("order[latestUploadedChapter]", "desc");
  } else if (options.sort === "rating") {
    params.append("order[rating]", "desc");
  } else {
    params.append("order[followedCount]", "desc");
  }

  if (options.genre && GENRE_TAG_IDS[options.genre]) {
    params.append("includedTags[]", GENRE_TAG_IDS[options.genre]);
  }

  const queryStr = params.toString();
  try {
    return await withCache(catalogCache, `cat:${queryStr}`, CATALOG_CACHE_TTL_MS, async () => {
      const data = await mdRequest<{ data: MangaDexManga[]; total: number }>(`/manga?${queryStr}`);
      const items = (data.data || []).map(parseMangaDexItem);
      const total = data.total || items.length;
      return {
        items,
        total,
        page,
        totalPages: Math.ceil(total / limit),
      };
    });
  } catch {
    return { items: [], total: 0, page, totalPages: 0 };
  }
}

export async function getLatestMangaUpdates(limit = 16): Promise<MangaItem[]> {
  try {
    const res = await fetchMangaDexCatalog({ sort: "latest", limit, page: 1 });
    return res.items;
  } catch {
    return [];
  }
}

export async function searchMangaDex(query: string, limit = 24, page = 1): Promise<MangaItem[]> {
  const encoded = encodeURIComponent(query);
  const offset = (page - 1) * limit;
  const data = await mdRequest<{ data: MangaDexManga[] }>(
    `/manga?title=${encoded}&limit=${limit}&offset=${offset}&includes[]=cover_art&includes[]=author&order[relevance]=desc&contentRating[]=safe&contentRating[]=suggestive`
  );

  return (data.data || []).map(parseMangaDexItem);
}

interface ChapterFeedItem {
  id: string;
  attributes: {
    chapter: string | null;
    title: string | null;
    publishAt: string;
    externalUrl?: string | null;
    pages?: number;
  };
  relationships?: Array<{ type: string; attributes?: { name?: string } }>;
}

interface ChapterFeedResponse {
  data: ChapterFeedItem[];
  total: number;
}

export async function getMangaDexDetails(
  id: string
): Promise<{ manga: MangaItem; chapters: ChapterItem[] }> {
  return withCache(detailsCache, `details:${id}`, DETAILS_CACHE_TTL_MS, async () => {
    const [mangaData, firstFeed] = await Promise.all([
      mdRequest<{ data: MangaDexManga }>(`/manga/${id}?includes[]=cover_art&includes[]=author`),
      mdRequest<ChapterFeedResponse>(
        `/manga/${id}/feed?translatedLanguage[]=en&order[chapter]=desc&limit=${FEED_PAGE_LIMIT}&offset=0&includes[]=scanlation_group`
      ),
    ]);

    const manga = parseMangaDexItem(mangaData.data);
    const allFeedItems: ChapterFeedItem[] = [...(firstFeed.data || [])];

    // Paginate additional chapter batches when a series exceeds 500 chapters
    const totalAvailable = Math.min(firstFeed.total || allFeedItems.length, MAX_FEED_CHAPTERS);
    for (let offset = FEED_PAGE_LIMIT; offset < totalAvailable; offset += FEED_PAGE_LIMIT) {
      const nextBatch = await mdRequest<ChapterFeedResponse>(
        `/manga/${id}/feed?translatedLanguage[]=en&order[chapter]=desc&limit=${FEED_PAGE_LIMIT}&offset=${offset}&includes[]=scanlation_group`
      );
      if (!nextBatch.data || nextBatch.data.length === 0) break;
      allFeedItems.push(...nextBatch.data);
    }

    // Deduplicate by chapter number while preferring readable scanlations over external official stubs
    const chapterMap = new Map<string, ChapterItem>();

    for (const item of allFeedItems) {
      const chapNum = item.attributes.chapter || "0";
      const externalUrl = item.attributes.externalUrl || undefined;
      const pagesCount = item.attributes.pages;
      const isReadable = !externalUrl && (pagesCount === undefined || pagesCount > 0);

      const existing = chapterMap.get(chapNum);
      if (existing) {
        const existingReadable = !existing.externalUrl && (existing.pagesCount === undefined || existing.pagesCount > 0);
        if (existingReadable || !isReadable) continue;
      }

      let group = "";
      if (item.relationships) {
        const g = item.relationships.find((r) => r.type === "scanlation_group");
        if (g?.attributes?.name) group = g.attributes.name;
      }

      chapterMap.set(chapNum, {
        id: item.id,
        mangaId: id,
        chapter: chapNum,
        title: item.attributes.title || `Chapter ${chapNum}`,
        publishedAt: item.attributes.publishAt,
        scanlationGroup: group,
        externalUrl,
        pagesCount,
        source: "mangadex",
      });
    }

    const chapters = Array.from(chapterMap.values());
    chapters.sort((a, b) => (parseFloat(b.chapter) || 0) - (parseFloat(a.chapter) || 0));

    return { manga, chapters };
  });
}

export async function getMangaDexChapterPages(
  chapterId: string,
  mangaId: string
): Promise<ChapterPages> {
  return withCache(atHomeCache, `athome:${chapterId}`, ATHOME_CACHE_TTL_MS, async () => {
    interface AtHomeResponse {
      baseUrl: string;
      chapter: {
        hash: string;
        data: string[];
        dataSaver?: string[];
      };
    }

    const atHome = await mdRequest<AtHomeResponse>(`/at-home/server/${chapterId}`);
    const baseUrl = atHome.baseUrl;
    const hash = atHome.chapter.hash;
    const rawData = atHome.chapter.data || [];
    const dataSaverList = atHome.chapter.dataSaver || [];

    if (rawData.length === 0) {
      throw new MangaDexExternalChapterError(
        undefined,
        "Chapter contains no self-hosted pages on MangaDex"
      );
    }

    const pages = rawData.map((fileName, idx) => {
      const directUrl = `${baseUrl}/data/${hash}/${fileName}`;
      const saverFile = dataSaverList[idx];
      const saverUrl = saverFile ? `${baseUrl}/data-saver/${hash}/${saverFile}` : null;
      return saverUrl
        ? `/api/proxy?url=${encodeURIComponent(directUrl)}&fallback=${encodeURIComponent(saverUrl)}`
        : `/api/proxy?url=${encodeURIComponent(directUrl)}`;
    });

    const dataSaverPages = dataSaverList.map((saverFile, idx) => {
      const saverUrl = `${baseUrl}/data-saver/${hash}/${saverFile}`;
      const fullFile = rawData[idx];
      const fullUrl = fullFile ? `${baseUrl}/data/${hash}/${fullFile}` : null;
      return fullUrl
        ? `/api/proxy?url=${encodeURIComponent(saverUrl)}&fallback=${encodeURIComponent(fullUrl)}`
        : `/api/proxy?url=${encodeURIComponent(saverUrl)}`;
    });

    return {
      chapterId,
      chapterNumber: "",
      title: "",
      mangaId,
      pages,
      dataSaverPages: dataSaverPages.length === pages.length ? dataSaverPages : undefined,
    };
  });
}
