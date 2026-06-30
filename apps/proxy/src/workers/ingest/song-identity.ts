import type { ChartInput } from "./transform.js";

export type SongIdentity = {
  songKey: string;
  name: string;
  artist: string;
  album: string | null;
  year: string | null;
  genre: string | null;
  albumArtMd5: string | null;
};

type StringField = "name" | "artist" | "album" | "year" | "genre" | "albumArtMd5";

export type ResolveSongOptions = {
  /**
   * Whether a chart comes from an official source (its `sourceSetlist` is set,
   * or an official charter like Harmonix/Neversoft). Resolved at load time;
   * defaults to "never" so the resolver stays pure.
   */
  isOfficial?: (chart: ChartInput) => boolean;
};

const isNonEmpty = (value: string | null): value is string =>
  value != null && value.trim().length > 0;

/** Compare two numeric score arrays; higher values rank first. */
const byScoreDesc = (a: number[], b: number[]): number => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return b[i] - a[i];
  }
  return 0;
};

/**
 * Pick the canonical value for one field across a song's charts, by the
 * deterministic priority (docs/21 §3c): base/studio form (name only) → official
 * source → agreement (mode) → quality (no issues, more instruments) → recency →
 * lexicographic, then lowest enchor id.
 */
const pickField = (
  charts: ChartInput[],
  field: StringField,
  isOfficial: (chart: ChartInput) => boolean,
): string | null => {
  const candidates = charts.filter((chart) => isNonEmpty(chart[field]));
  if (candidates.length === 0) return null;

  const frequency = new Map<string, number>();
  for (const chart of candidates) {
    const key = chart[field]!.toLowerCase();
    frequency.set(key, (frequency.get(key) ?? 0) + 1);
  }

  const score = (chart: ChartInput): number[] => [
    field === "name" && chart.variant === "studio" ? 1 : 0,
    isOfficial(chart) ? 1 : 0,
    frequency.get(chart[field]!.toLowerCase()) ?? 0,
    chart.flags.hasIssues ? 0 : 1,
    chart.instruments.length,
    chart.modifiedAt.getTime(),
  ];

  const [winner] = [...candidates].sort((x, y) => {
    const scored = byScoreDesc(score(x), score(y));
    if (scored !== 0) return scored;
    if (x[field] !== y[field]) return x[field]! < y[field]! ? -1 : 1; // lexicographic
    return x.enchorChartId - y.enchorChartId; // lowest id
  });

  return winner[field];
};

/**
 * Resolve a Song's canonical display identity from its charts — each field
 * independently and deterministically, so re-ingest never flaps. `charts` must
 * all share one songKey (a song group).
 */
export const resolveSongIdentity = (
  charts: ChartInput[],
  options: ResolveSongOptions = {},
): SongIdentity => {
  if (charts.length === 0) {
    throw new Error("resolveSongIdentity: cannot resolve a song with no charts");
  }
  const isOfficial = options.isOfficial ?? (() => false);

  return {
    songKey: charts[0].songKey,
    name: pickField(charts, "name", isOfficial) ?? "",
    artist: pickField(charts, "artist", isOfficial) ?? "",
    album: pickField(charts, "album", isOfficial),
    year: pickField(charts, "year", isOfficial),
    genre: pickField(charts, "genre", isOfficial),
    albumArtMd5: pickField(charts, "albumArtMd5", isOfficial),
  };
};
