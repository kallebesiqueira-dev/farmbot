const hits = new Map<string, { count: number; until: number }>()

/** A light brake per visitor, kept in memory: enough for a demo that costs nothing. */
export function tooMany(key: string, max: number, windowMs = 60_000, now = Date.now()): boolean {
  if (hits.size > 5000) for (const [name, hit] of hits) if (hit.until < now) hits.delete(name)
  const hit = hits.get(key)
  if (!hit || hit.until < now) { hits.set(key, { count: 1, until: now + windowMs }); return false }
  return ++hit.count > max
}
