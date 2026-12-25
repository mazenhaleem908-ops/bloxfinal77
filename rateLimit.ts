/** Fixed-window, in-memory limiter. Per server instance only. */
export function createRateLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, { count: number; reset: number }>();
  return (key: string): boolean => {
    const t = now();
    const h = hits.get(key);
    if (!h || t >= h.reset) {
      if (hits.size > 10000) hits.clear();
      hits.set(key, { count: 1, reset: t + windowMs });
      return true;
    }
    return ++h.count <= max;
  };
}
