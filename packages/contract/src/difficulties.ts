/**
 * The four Clone Hero difficulty tiers, in canonical easy→expert order. Charts carry per-instrument
 * difficulty tiers (which are charted, i.e. noteCount > 0); this order drives the compact badge
 * ("EMHX" = all four, "HX" = hard+expert, "X" = expert-only) and any tier sorting. Keys match the
 * `/config` difficulty keys (and the `Difficulty` lookup). The first letter of each key is its badge
 * glyph (E / M / H / X).
 */
export const DIFFICULTY_ORDER = ["easy", "medium", "hard", "expert"] as const;
export type DifficultyKey = (typeof DIFFICULTY_ORDER)[number];

/** Order a set of tier keys by {@link DIFFICULTY_ORDER}, dropping unknowns. */
export const orderDifficulties = (tiers: readonly string[]): string[] =>
  DIFFICULTY_ORDER.filter((d) => tiers.includes(d));
