import { MangaItem } from "../types";

const COMICK_API = "https://api.comick.dev";

interface ComickSearchItem {
  id: number;
  hid: string;
  slug: string;
  title: string;
  rating?: string;
  country?: string;
  desc?: string;
  md_covers?: Array<{ b2key: string }>;
  genres?: string[];
  last_chapter?: number;
}

function parseComickItem(item: ComickSearchItem): MangaItem {
  const coverKey = item.md_covers?.[0]?.b2key;
  const rawCover = coverKey
    ? `https://meo.comick.pictures/${coverKey}`
    : `https://placehold.co/400x600/18181b/ffffff?text=${encodeURIComponent(item.title.slice(0, 15))}`;

  return {
    id: item.hid,
    title: item.title,
    coverUrl: `/api/proxy?url=${encodeURIComponent(rawCover)}`,
    description: item.desc || "",
    source: "comick",
    rating: item.rating ? parseFloat(item.rating).toFixed(1) : undefined,
    country: item.country || "kr",
    lastChapter: item.last_chapter ? String(item.last_chapter) : undefined,
  };
}

export async function searchComick(query: string, limit = 20): Promise<MangaItem[]> {
  try {
    const res = await fetch(`${COMICK_API}/v1.0/search?q=${encodeURIComponent(query)}&limit=${limit}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });

    if (!res.ok) return [];
    const data = (await res.json()) as ComickSearchItem[];
    if (!Array.isArray(data)) return [];

    return data.map(parseComickItem);
  } catch {
    return [];
  }
}

export async function getTrendingComick(): Promise<MangaItem[]> {
  try {
    const res = await fetch(`${COMICK_API}/top?type=trending`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(3500),
      cache: "no-store",
    });

    if (!res.ok) return [];
    const data = await res.json();
    const rankList = (data.rank || []) as ComickSearchItem[];
    return rankList.map(parseComickItem);
  } catch {
    return [];
  }
}
