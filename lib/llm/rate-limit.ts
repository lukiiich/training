// Простой лимит частоты в памяти процесса: защищает бюджет API от случайных
// повторов. На нескольких инстансах лимит считается для каждого отдельно.
export type RateLimiter = (key: string, now?: number) => boolean;

export function createRateLimiter(limit: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>();
  return (key, now = Date.now()) => {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}
