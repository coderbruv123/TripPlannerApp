/* Recent trip searches kept in this browser only. This is a per-viewer
   convenience, not account data, so every access is guarded: storage can be
   blocked (private windows, disabled site data) and must never break the page. */

export type RecentSearch = {
  label: string;
  url: string;
  savedAt: string;
};

const STORAGE_KEY = "tp.recentSearches";
const MAX_RECENT = 6;

function isRecentSearch(value: unknown): value is RecentSearch {
  if (!value || typeof value !== "object") return false;

  const entry = value as Record<string, unknown>;

  return (
    typeof entry.label === "string" &&
    typeof entry.url === "string" &&
    typeof entry.savedAt === "string" &&
    entry.url.startsWith("/trip?")
  );
}

export function readRecentSearches(): RecentSearch[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed) ? parsed.filter(isRecentSearch).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

/** Puts a search at the top, drops any duplicate of it, and keeps the newest six. */
export function rememberSearch(entry: { label: string; url: string }): void {
  try {
    const next: RecentSearch[] = [
      { ...entry, savedAt: new Date().toISOString() },
      ...readRecentSearches().filter((item) => item.url !== entry.url),
    ].slice(0, MAX_RECENT);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the search still works, it just isn't remembered.
  }
}

export function clearRecentSearches(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is blocked.
  }
}
