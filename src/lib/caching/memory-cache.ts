interface CacheEntry<T> {
  value: T;
  fetchedAt: number;
  expiresAt: number;
  lastError?: string;
}

const globalCacheStore = globalThis as unknown as {
  __solarSentinelCache?: Map<string, CacheEntry<unknown>>;
  __solarSentinelInFlight?: Map<string, Promise<unknown>>;
};

const cacheMap =
  globalCacheStore.__solarSentinelCache ??
  (globalCacheStore.__solarSentinelCache = new Map());

const inFlightMap =
  globalCacheStore.__solarSentinelInFlight ??
  (globalCacheStore.__solarSentinelInFlight = new Map());

export function getCachedEntry<T>(key: string): CacheEntry<T> | undefined {
  return cacheMap.get(key) as CacheEntry<T> | undefined;
}

export function setCachedEntry<T>(key: string, value: T, ttlMs: number): CacheEntry<T> {
  const now = Date.now();
  const entry: CacheEntry<T> = {
    value,
    fetchedAt: now,
    expiresAt: now + ttlMs,
  };
  cacheMap.set(key, entry);
  return entry;
}

/**
 * Deduplicates concurrent server fetches for the same key and preserves stale fallback on transient errors.
 */
export async function withServerCache<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>
): Promise<{ data: T; cacheAgeSeconds: number; stale: boolean; error?: string }> {
  const now = Date.now();
  const existing = getCachedEntry<T>(key);

  if (existing && existing.expiresAt > now) {
    return {
      data: existing.value,
      cacheAgeSeconds: Math.round((now - existing.fetchedAt) / 1000),
      stale: false,
    };
  }

  const inflight = inFlightMap.get(key) as Promise<T> | undefined;
  if (inflight) {
    const data = await inflight;
    const updated = getCachedEntry<T>(key);
    return {
      data,
      cacheAgeSeconds: updated ? Math.round((Date.now() - updated.fetchedAt) / 1000) : 0,
      stale: false,
    };
  }

  const promise = fetcher();
  inFlightMap.set(key, promise);

  try {
    const data = await promise;
    setCachedEntry(key, data, ttlMs);
    return {
      data,
      cacheAgeSeconds: 0,
      stale: false,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown upstream error";
    if (existing) {
      return {
        data: existing.value,
        cacheAgeSeconds: Math.round((Date.now() - existing.fetchedAt) / 1000),
        stale: true,
        error: message,
      };
    }
    throw err;
  } finally {
    inFlightMap.delete(key);
  }
}
