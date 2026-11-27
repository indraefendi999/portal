// Client-Side In-Memory Cache untuk perpindahan menu instan (0 detik)
const memoryCache = new Map();

export function getCachedData(key) {
  if (!memoryCache.has(key)) return null;
  return memoryCache.get(key);
}

export function setCachedData(key, value) {
  memoryCache.set(key, {
    data: value,
    timestamp: Date.now(),
  });
}

export function invalidateCachePrefix(prefix) {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}

export function clearAllCache() {
  memoryCache.clear();
}
