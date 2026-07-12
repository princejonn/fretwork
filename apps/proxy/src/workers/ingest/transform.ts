import {
  detectVariant,
  isDegenerateSongKey,
  songKey,
  splitAuthors,
  type VariantKey,
} from "@fretwork/core";
import { parseYear } from "./parse-year.js";
import { artUrl, downloadUrl } from "../../utils/media-url.js";

// enchor instrument key → its diff_* rating field on the row.
const INSTRUMENT_DIFF_FIELD: Record<string, string> = {
  guitar: "diff_guitar",
  guitarcoop: "diff_guitar_coop",
  rhythm: "diff_rhythm",
  bass: "diff_bass",
  drums: "diff_drums",
  keys: "diff_keys",
  guitarghl: "diff_guitarghl",
  guitarcoopghl: "diff_guitar_coop_ghl",
  rhythmghl: "diff_rhythm_ghl",
  bassghl: "diff_bassghl",
};

type NoteCount = { instrument: string; difficulty: string; count: number };
type MaxNpsEntry = { instrument: string; difficulty: string; nps: number };
type TrackHashEntry = { instrument: string; difficulty: string; hash: string };

/** enchor's issue-array element shapes (a code + human description; note issues add instrument/
 *  difficulty + a `[mm:ss]:` timestamp on the description). We keep the code + count + one sample. */
type FolderIssue = { folderIssue?: string; description?: string };
type MetadataIssue = { metadataIssue?: string; description?: string };
type NoteIssue = {
  noteIssue?: string;
  instrument?: string;
  difficulty?: string;
  description?: string;
};

type NotesData = {
  instruments?: string[];
  noteCounts?: NoteCount[];
  maxNps?: MaxNpsEntry[];
  trackHashes?: TrackHashEntry[];
  effectiveLength?: number;
  hasSoloSections?: boolean;
  hasForcedNotes?: boolean;
  hasOpenNotes?: boolean;
  hasTapNotes?: boolean;
  hasLyrics?: boolean;
  hasVocals?: boolean;
  hasFlexLanes?: boolean;
  has2xKick?: boolean;
  chartIssues?: NoteIssue[];
};

/**
 * The subset of an enchor `/search/advanced` row the transform reads. Field names
 * here mirror ENCHOR'S wire keys verbatim — this is the translation boundary: what
 * enchor calls something, it calls it, and we rename to our own vocabulary on the
 * way out (in `transformRow` below). The notable one is `charter` → our `author`
 * (see the `charter` field and its mapping to `authors`).
 */
export type EnchorRow = {
  chartId: number;
  md5: string;
  chartHash: string;
  albumArtMd5?: string | null;
  icon?: string | null;
  packName?: string | null;
  name?: string | null;
  artist?: string | null;
  album?: string | null;
  year?: string | null;
  genre?: string | null;
  /**
   * Enchor's term for the chart's author credit(s). We translate this to our
   * `author` concept (renamed from "charter" to avoid confusion with `Chart`):
   * downstream, everything is `author`/`Author`/`authorId`. This is the ONLY place
   * enchor's `charter` term survives — do NOT rename it, it must match enchor's key.
   */
  charter?: string | null;
  song_length?: number | null;
  modifiedTime: string;
  modchart?: boolean;
  hasVideoBackground?: boolean;
  drumsReviewed?: boolean;
  five_lane_drums?: boolean;
  pro_drums?: boolean;
  notesData?: NotesData;
  folderIssues?: FolderIssue[];
  metadataIssues?: MetadataIssue[];
  [key: string]: unknown; // diff_* fields read dynamically
};

export type InstrumentInput = { instrument: string; rating: number | null };

/** One charted difficulty tier (per instrument) — keys resolved to ids by the loader. */
export type DifficultyInput = {
  instrument: string;
  difficulty: string;
  noteCount: number;
  maxNps: number | null;
  trackHash: string | null;
};

export type ChartFlags = {
  hasSoloSections: boolean;
  hasForcedNotes: boolean;
  hasOpenNotes: boolean;
  hasTapNotes: boolean;
  hasLyrics: boolean;
  hasVocals: boolean;
  hasFlexLanes: boolean;
  has2xKick: boolean;
  hasVideoBackground: boolean;
  modchart: boolean;
};

/** One aggregated chart problem: enchor code + its group + occurrence count + a sample detail. */
export type ChartIssueInput = {
  code: string;
  group: string;
  count: number;
  sample: string | null;
};

/** Enriched, normalized chart ready to load (lookups still by key/name; the loader resolves ids). */
export type ChartInput = {
  enchorChartId: number;
  downloadUrl: string;
  chartHash: string;
  md5: string;
  artUrl: string | null;
  icon: string | null;
  source: string | null;
  songKey: string;
  name: string | null;
  artist: string | null;
  album: string | null;
  year: string | null;
  genre: string | null;
  variant: VariantKey;
  authors: string[];
  instruments: InstrumentInput[];
  difficulties: DifficultyInput[];
  drumType: string | null;
  drumsReviewed: boolean;
  lengthSec: number | null;
  yearNum: number | null;
  avgNps: number | null;
  maxNps: number | null;
  flags: ChartFlags;
  /** Aggregated problems (one per code); `issueCount` = sum of their counts. */
  issues: ChartIssueInput[];
  issueCount: number;
  modifiedAt: Date;
};

/** A non-negative number, else null (enchor uses -1 / "?" for unknown difficulties). */
const nonNegative = (value: unknown): number | null =>
  typeof value === "number" && value >= 0 ? value : null;

/** Leading `[mm:ss.xx]: ` timestamp on note-issue descriptions — stripped so the sample reads as a
 *  generic problem statement (the specific timestamp is noise once we're only keeping one sample). */
const NOTE_TIMESTAMP = /^\[\d{1,2}:\d{2}(?:\.\d+)?\]:\s*/;

/**
 * Fold a row's three issue arrays (folder/metadata/note) into one entry per code — count occurrences,
 * keep the first description as a sample. Collapses the note-issue firehose (17k `badSustainGap` → a
 * single count) while preserving the specific folder/metadata problems. Order-stable (first-seen).
 */
export const aggregateIssues = (row: EnchorRow): ChartIssueInput[] => {
  const byCode = new Map<string, ChartIssueInput>();
  const add = (group: string, code: unknown, description: unknown): void => {
    if (typeof code !== "string" || code.length === 0) return;
    const existing = byCode.get(code);
    if (existing) {
      existing.count += 1;
      return;
    }
    const desc = typeof description === "string" ? description : null;
    const sample =
      (group === "note" && desc ? desc.replace(NOTE_TIMESTAMP, "") : desc) || null;
    byCode.set(code, { code, group, count: 1, sample });
  };
  for (const x of row.folderIssues ?? []) add("folder", x?.folderIssue, x?.description);
  for (const x of row.metadataIssues ?? [])
    add("metadata", x?.metadataIssue, x?.description);
  for (const x of row.notesData?.chartIssues ?? [])
    add("note", x?.noteIssue, x?.description);
  return [...byCode.values()];
};

/**
 * Map one captured enchor row to a normalized {@link ChartInput}, computing the
 * derived fields (songKey, variant, split authors, per-instrument ratings,
 * drum type, length/year, avg/max NPS, flags). Returns `null` for a degenerate
 * songKey (no usable identity) — those charts are skipped.
 */
export const toChartInput = (row: EnchorRow): ChartInput | null => {
  const key = songKey(row.artist, row.name);
  if (isDegenerateSongKey(key)) return null;

  const notes: NotesData = row.notesData ?? {};
  const instrumentKeys = notes.instruments ?? [];

  const instruments: InstrumentInput[] = instrumentKeys.map((instrument) => {
    const field = INSTRUMENT_DIFF_FIELD[instrument];
    return { instrument, rating: field ? nonNegative(row[field]) : null };
  });

  // Per-tier breakdown, keyed by `${instrument}|${difficulty}` — noteCounts drive
  // which tiers exist; maxNps + trackHashes enrich each (loader resolves ids).
  const tierKey = (e: { instrument: string; difficulty: string }): string =>
    `${e.instrument}|${e.difficulty}`;
  const npsByTier = new Map((notes.maxNps ?? []).map((e) => [tierKey(e), e.nps]));
  const hashByTier = new Map((notes.trackHashes ?? []).map((e) => [tierKey(e), e.hash]));
  // count > 0 only: enchor includes empty (0-note) tiers; those aren't actually
  // charted, so — like Bridge's difficulty-badges — they don't count as coverage.
  const difficulties: DifficultyInput[] = (notes.noteCounts ?? [])
    .filter((nc) => (nc.count ?? 0) > 0)
    .map((nc) => ({
      instrument: nc.instrument,
      difficulty: nc.difficulty,
      noteCount: nc.count,
      maxNps: npsByTier.get(tierKey(nc)) ?? null,
      trackHash: hashByTier.get(tierKey(nc)) ?? null,
    }));

  const drumType = instrumentKeys.includes("drums")
    ? row.five_lane_drums
      ? "fiveLane"
      : row.pro_drums
        ? "fourLanePro"
        : "fourLane"
    : null;

  const effectiveLengthSec = notes.effectiveLength ? notes.effectiveLength / 1000 : null;
  const peakNoteCount = (notes.noteCounts ?? []).reduce(
    (m, nc) => Math.max(m, nc.count ?? 0),
    0,
  );
  const avgNps =
    effectiveLengthSec && peakNoteCount
      ? Number((peakNoteCount / effectiveLengthSec).toFixed(2))
      : null;
  const maxNps =
    (notes.maxNps ?? []).reduce((m, x) => Math.max(m, x.nps ?? 0), 0) || null;

  const yearNum = parseYear(row.year);

  const issues = aggregateIssues(row);
  const issueCount = issues.reduce((sum, issue) => sum + issue.count, 0);

  return {
    enchorChartId: row.chartId,
    downloadUrl: downloadUrl(row.md5, Boolean(row.hasVideoBackground)),
    chartHash: row.chartHash,
    md5: row.md5,
    artUrl: artUrl(row.albumArtMd5 ?? null),
    icon: row.icon ? row.icon : null,
    source: row.packName?.trim() || null,
    songKey: key,
    name: row.name ?? null,
    artist: row.artist ?? null,
    album: row.album ?? null,
    year: row.year ?? null,
    genre: row.genre ? row.genre : null,
    variant: detectVariant(row.name),
    // translate enchor's `charter` credit string → our list of `authors`
    authors: splitAuthors(row.charter),
    instruments,
    difficulties,
    drumType,
    drumsReviewed: Boolean(row.drumsReviewed),
    lengthSec:
      typeof row.song_length === "number" ? Math.round(row.song_length / 1000) : null,
    yearNum,
    avgNps,
    maxNps,
    flags: {
      hasSoloSections: Boolean(notes.hasSoloSections),
      hasForcedNotes: Boolean(notes.hasForcedNotes),
      hasOpenNotes: Boolean(notes.hasOpenNotes),
      hasTapNotes: Boolean(notes.hasTapNotes),
      hasLyrics: Boolean(notes.hasLyrics),
      hasVocals: Boolean(notes.hasVocals),
      hasFlexLanes: Boolean(notes.hasFlexLanes),
      has2xKick: Boolean(notes.has2xKick),
      hasVideoBackground: Boolean(row.hasVideoBackground),
      modchart: Boolean(row.modchart),
    },
    issues,
    issueCount,
    modifiedAt: new Date(row.modifiedTime),
  };
};
