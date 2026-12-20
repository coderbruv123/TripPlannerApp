/**
 * Small localStorage-backed cache for JSON API responses.
 * Used as an offline fallback ("offline to test") and to speed up repeat searches.
 */

type CacheEntry<T> = {
  /** epoch ms */
  ts: number;
  data: T;
};

const PREFIX = "tp.cache.v1:";

function keyFor(key: string): string {
  return PREFIX + key;
}

export function readCache<T>(key: string, maxAgeMs?: number): T | null {
  try {
    const raw = localStorage.getItem(keyFor(key));
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (!entry || typeof entry.ts !== "number") return null;
    if (maxAgeMs !== undefined && Date.now() - entry.ts > maxAgeMs) return null;
    return entry.data as T;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T): void {
  try {
    const entry: CacheEntry<T> = { ts: Date.now(), data };
    localStorage.setItem(keyFor(key), JSON.stringify(entry));
  } catch {
    // Storage may be full/blocked; caching is best-effort.
  }
}

export function removeCache(key: string): void {
  try {
    localStorage.removeItem(keyFor(key));
  } catch {
    // ignore
  }
}

/** Stable key for an object (sorted keys) so equivalent searches map together. */
export function stableKey(parts: Record<string, unknown>): string {
  const sorted = Object.keys(parts)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(parts[k] ?? ""))}`);
  return sorted.join("&");
}
