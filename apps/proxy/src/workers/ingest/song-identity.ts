export type SongIdentity = {
  songKey: string;
  name: string;
  artist: string;
  album: string | null;
  year: string | null;
  genre: string | null;
  albumArtMd5: string | null;
};

/**
 * The subset of a chart the identity resolver reads. Both a fresh {@link ChartInput}
 * and an existing DB chart (reconstructed) satisfy it, so a delta can re-resolve a
 * song from its FULL chart set (changed + existing) rather than the changed few.
 */
export type IdentityInput = {
  songKey: string;
  name: string | null;
  artist: string | null;
  album: string | null;
  year: string | null;
  genre: string | null;
  albumArtMd5: string | null;
  variant: string;
  issueCount: number;
  instruments: ReadonlyArray<unknown>;
  modifiedAt: Date;
  enchorChartId: number;
};

type StringField = "name" | "artist" | "album" | "year" | "genre" | "albumArtMd5";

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
 * deterministic priority (docs/21 §3c): base/studio form (name only) → agreement
 * (mode) → quality (no issues, more instruments) → recency → lexicographic, then
 * lowest enchor id.
 */
const pickField = (charts: IdentityInput[], field: StringField): string | null => {
  const candidates = charts.filter((chart) => isNonEmpty(chart[field]));
  if (candidates.length === 0) return null;

  const frequency = new Map<string, number>();
  for (const chart of candidates) {
    const key = chart[field]!.toLowerCase();
    frequency.set(key, (frequency.get(key) ?? 0) + 1);
  }

  const score = (chart: IdentityInput): number[] => [
    field === "name" && chart.variant === "studio" ? 1 : 0,
    frequency.get(chart[field]!.toLowerCase()) ?? 0,
    -chart.issueCount, // fewer problems wins (0 issues beats any)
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
export const resolveSongIdentity = (charts: IdentityInput[]): SongIdentity => {
  if (charts.length === 0) {
    throw new Error("resolveSongIdentity: cannot resolve a song with no charts");
  }

  return {
    songKey: charts[0].songKey,
    name: pickField(charts, "name") ?? "",
    artist: pickField(charts, "artist") ?? "",
    album: pickField(charts, "album"),
    year: pickField(charts, "year"),
    genre: pickField(charts, "genre"),
    albumArtMd5: pickField(charts, "albumArtMd5"),
  };
};
