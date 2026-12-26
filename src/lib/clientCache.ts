"use client";

/**
 * Ultra-lightweight in-memory Stale-While-Revalidate cache for tab switching.
 * Renders previously visited sections instantaneously (~0ms) while silently
 * refreshing fresh server data in the background.
 */
const memoryCache = new Map<string, { data: unknown; ts: number }>();

export function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  return entry ? (entry.data as T) : null;
}

export function setCached<T>(key: string, data: T): void {
  memoryCache.set(key, { data, ts: Date.now() });
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }
}

export function emitMeChanged(): void {
  if (typeof window !== "undefined") {
    invalidateCache("me");
    window.dispatchEvent(new CustomEvent("ct:me-changed"));
  }
}
