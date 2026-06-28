// Variant classification from a chart/song name. Grouping folds parentheticals
// away (one Song), so the studio/live/cover/… distinction is carried per chart
// by this tag (used by the preference resolver / smart download).

export type VariantKey =
  "studio" | "live" | "prototype" | "acoustic" | "cover" | "remix" | "other";

/**
 * Classify a name into a variant. A recognized keyword wins; a leftover
 * parenthetical with no keyword is "other"; a clean name is "studio" (the base
 * form). e.g. "Enter Sandman" → studio, "… (Live)" → live, "… (S&M)" → other.
 */
export const detectVariant = (name: string | null | undefined): VariantKey => {
  const n = (name ?? "").toLowerCase();
  if (/\bprototype\b/.test(n)) return "prototype";
  if (/\blive\b/.test(n)) return "live";
  if (/\bacoustic\b/.test(n)) return "acoustic";
  if (/\bcover\b/.test(n)) return "cover";
  if (/\bremix\b/.test(n)) return "remix";
  return /\([^)]*\)/.test(n) ? "other" : "studio";
};
