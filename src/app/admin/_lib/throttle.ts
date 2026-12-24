import "server-only";

const WINDOW = 10 * 60_000;
const LIMIT = 5;
const attempts = new Map<string, number[]>();

/** Counts this attempt up front, so parallel guesses cannot slip past. False once the limit is used up. */
export function takeAttempt(key: string) {
  const now = Date.now();
  if (attempts.size > 5000) for (const [k, t] of attempts) if (t.every((x) => now - x > WINDOW)) attempts.delete(k);
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= LIMIT) return false;
  attempts.set(key, [...recent, now]);
  return true;
}
export const clearAttempts = (key: string) => void attempts.delete(key);
