import type { Settings } from "./settings-store";

/** A playable instrument option from the chart-preview endpoint: the config key + the difficulty
 *  tiers it charts. */
export interface PreviewInstrumentOption {
  instrument: string;
  difficulties: string[];
}

// Hardest first — the difficulty we default the preview to.
const DIFFICULTY_ORDER = ["expert", "hard", "medium", "easy"] as const;

/**
 * Which instrument + difficulty the chart-preview player should render, driven by the user's
 * {@link Settings} — the SAME instrument priority that picks the auto-download chart. Walk the
 * settings instruments in priority order, **required ones first**, and take the first the chart
 * actually charts; fall back to any other settings instrument (priority order), then whatever the
 * chart offers. Difficulty defaults to the hardest charted tier. `null` when the chart charts nothing
 * playable (the caller then hides "Watch").
 */
export const pickPreviewInstrument = (
  available: PreviewInstrumentOption[],
  settings: Settings,
): { instrument: string; difficulty: string } | null => {
  const has = (key: string) => available.some((a) => a.instrument === key);
  const required = settings.instruments.filter((i) => i.required).map((i) => i.key);
  const wanted = settings.instruments.map((i) => i.key);
  const instrument = required.find(has) ?? wanted.find(has) ?? available[0]?.instrument;
  if (!instrument) return null;
  const option = available.find((a) => a.instrument === instrument);
  const difficulty =
    DIFFICULTY_ORDER.find((d) => option?.difficulties.includes(d)) ??
    option?.difficulties[0];
  if (!difficulty) return null;
  return { instrument, difficulty };
};
