export interface MangaItem {
  id: string; // Manga identifier
  title: string;
  coverUrl: string;
  description: string;
  status?: string;
  source: 'mangadex' | 'comick';
  author?: string;
  rating?: string | number;
  country?: string; // 'jp' | 'kr' | 'cn'
  genres?: string[];
  lastChapter?: string;
  recentChapters?: Array<{
    id?: string;
    chapter: string;
    timeAgo?: string;
  }>;
}

export interface ChapterItem {
  id: string; // Chapter identifier
  mangaId: string;
  chapter: string; // e.g. "1", "12.5"
  title: string;
  publishedAt?: string;
  scanlationGroup?: string;
  externalUrl?: string; // Set when hosted on an external platform (e.g. MangaPlus)
  pagesCount?: number;
  source: 'mangadex' | 'comick';
}

export interface ChapterPages {
  chapterId: string;
  chapterNumber: string;
  title: string;
  mangaId: string;
  pages: string[]; // List of direct or proxied image URLs
  dataSaverPages?: string[]; // Compressed fast-loading image URLs
  prevChapterId?: string;
  nextChapterId?: string;
}

export interface ReadingHistoryItem {
  mangaId: string;
  title: string;
  coverUrl: string;
  source: 'mangadex' | 'comick';
  lastChapterId: string;
  lastChapterNumber: string;
  lastPage: number;
  updatedAt: number; // timestamp
}

export interface BookmarkItem {
  mangaId: string;
  title: string;
  coverUrl: string;
  source: 'mangadex' | 'comick';
  addedAt: number;
}
