/**
 * Odesli soft-throttles by IP with a 429 and NO `Retry-After`, so once throttled it 429s the first
 * call of every cycle — per-request spacing can't help. Instead we cool down ACROSS cycles: the Nth
 * consecutive rate-limit waits exponentially from 15m, capped at 6h (15m → 30m → 1h → 2h → 4h → 6h).
 * A clean cycle resets the counter. Pure so it's unit-testable (the worker owns the mutable state).
 */
export const ODESLI_COOLDOWN_BASE_MS = 15 * 60_000;
export const ODESLI_COOLDOWN_MAX_MS = 6 * 60 * 60_000;

export const odesliCooldownMs = (consecutive: number): number =>
  Math.min(ODESLI_COOLDOWN_BASE_MS * 2 ** consecutive, ODESLI_COOLDOWN_MAX_MS);
