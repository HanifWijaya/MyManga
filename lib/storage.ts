"use client";

import { ReadingHistoryItem, BookmarkItem } from "./types";

const HISTORY_KEY = "personal_manga_history";
const BOOKMARKS_KEY = "personal_manga_bookmarks";

export function getReadingHistory(): ReadingHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveReadingProgress(item: Omit<ReadingHistoryItem, "updatedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const history = getReadingHistory().filter((h) => h.mangaId !== item.mangaId);
    history.unshift({ ...item, updatedAt: Date.now() });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
  } catch (e) {
    console.error("Failed to save progress", e);
  }
}

export function getBookmarks(): BookmarkItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleBookmark(item: Omit<BookmarkItem, "addedAt">): boolean {
  if (typeof window === "undefined") return false;
  try {
    const bookmarks = getBookmarks();
    const exists = bookmarks.some((b) => b.mangaId === item.mangaId);
    let updated: BookmarkItem[];
    if (exists) {
      updated = bookmarks.filter((b) => b.mangaId !== item.mangaId);
    } else {
      updated = [{ ...item, addedAt: Date.now() }, ...bookmarks];
    }
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(updated));
    return !exists;
  } catch {
    return false;
  }
}

export function isBookmarked(mangaId: string): boolean {
  return getBookmarks().some((b) => b.mangaId === mangaId);
}
