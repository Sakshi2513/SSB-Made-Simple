import "server-only";

// Simple per-instance limiter: at most `max` calls per `windowMs` for one key (e.g. a user id).
// It slows down guessing and spam; the hard limits (AI tries per entry, price, access) are enforced separately.
const hits = new Map<string, number[]>();

export function tooMany(key: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return recent.length > max;
}

export const limited = () => Response.json({ error: "Too many attempts. Please wait a minute and try again." }, { status: 429 });
