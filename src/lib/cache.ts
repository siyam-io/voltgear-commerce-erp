/**
 * Lightweight in-memory TTL cache for server-side Neon DB queries.
 * Dramatically reduces cross-region round-trip latency (us-east-1) for
 * frequently read site settings, categories, flash sales, and catalog facets.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const globalForCache = globalThis as unknown as {
  __voltgearCache?: Map<string, CacheEntry<unknown>>;
};

const store = globalForCache.__voltgearCache ?? new Map<string, CacheEntry<unknown>>();
globalForCache.__voltgearCache = store;

export async function cachedQuery<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const now = Date.now();
  const existing = store.get(key) as CacheEntry<T> | undefined;
  if (existing && existing.expiresAt > now) {
    return existing.value;
  }

  const value = await fetcher();
  store.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}
