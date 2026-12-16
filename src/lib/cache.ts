import { unstable_cache, revalidateTag } from "next/cache";

/**
 * Lightweight in-memory TTL cache + Next.js tag-based caching (`unstable_cache` / `revalidateTag`)
 * for server-side PostgreSQL queries across storefront routes.
 */

export const CACHE_TAGS = {
  products: "products",
  categories: "categories",
  flashSales: "flash-sales",
  blogs: "blogs",
  settings: "settings",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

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
  fetcher: () => Promise<T>,
  tags?: CacheTag[]
): Promise<T> {
  if (tags && tags.length > 0) {
    const revalidateSeconds = Math.max(10, Math.round(ttlMs / 1000));
    const fn = unstable_cache(fetcher, [key], {
      revalidate: revalidateSeconds,
      tags,
    });
    return fn();
  }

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

export function revalidateStorefrontTags(tags: CacheTag[], memoryPrefix?: string): void {
  invalidateCache(memoryPrefix);
  for (const tag of tags) {
    try {
      revalidateTag(tag);
    } catch {
      // Ignore outside request context
    }
  }
}
