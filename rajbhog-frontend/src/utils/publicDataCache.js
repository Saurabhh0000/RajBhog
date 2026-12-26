import axiosInstance from "../api/axiosInstance";

const CACHE_TTL_MS = 15_000;
const responseCache = new Map();

/**
 * Deduplicates concurrent and short-lived GET requests for shared public endpoints
 * (e.g. /api/settings/public, /api/coupons/public-banners) across banner components.
 */
export function getCachedPublic(url) {
  const now = Date.now();
  const entry = responseCache.get(url);

  if (entry) {
    if (entry.promise) return entry.promise;
    if (now - entry.timestamp < CACHE_TTL_MS) {
      return Promise.resolve(entry.response);
    }
  }

  const promise = axiosInstance
    .get(url)
    .then((response) => {
      responseCache.set(url, { response, timestamp: Date.now(), promise: null });
      return response;
    })
    .catch((err) => {
      responseCache.delete(url);
      throw err;
    });

  responseCache.set(url, { response: null, timestamp: now, promise });
  return promise;
}

export function invalidatePublicCache(url) {
  if (url) {
    responseCache.delete(url);
  } else {
    responseCache.clear();
  }
}
