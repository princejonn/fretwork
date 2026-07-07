import { z } from "zod";

/** Which enchor array a code came from — the client's display grouping for the problem list. */
export const ISSUE_GROUPS = ["folder", "metadata", "note"] as const;
export type IssueGroup = (typeof ISSUE_GROUPS)[number];

/**
 * Canonical chart-issue codes, grouped. The full vocabulary observed across the enchor catalog
 * (`folderIssues` / `metadataIssues` / `notesData.chartIssues`), ordered by prevalence — which
 * doubles as the client's filter display order. The client translates each code via i18n
 * (`issue.<code>`); the proxy stores/serves codes only, never labels. This is the DOCUMENTED set,
 * not a hard gate: ingest stores an unseen code too (nothing lost), it just won't appear in this
 * filter list / have an i18n key until added here.
 */
export const ISSUE_CODES: Record<IssueGroup, readonly string[]> = {
  folder: [
    "albumArtSize",
    "badVideo",
    "noAlbumArt",
    "badIniLine",
    "invalidIni",
    "multipleIniFiles",
    "invalidAudio",
    "multipleChart",
    "multipleAudio",
    "multipleAlbumArt",
    "badAlbumArt",
    "multipleVideo",
    "invalidChart",
  ],
  metadata: ["missingValue", "extraValue", "invalidValue"],
  note: [
    "badSustainGap",
    "difficultyForbiddenNote",
    "babySustain",
    "badEndEvent",
    "noDrumActivationLanes",
    "smallLeadingSilence",
    "noStarPower",
    "emptyStarPower",
    "misalignedTimeSignature",
    "brokenNote",
    "invalidChord",
    "difficultyNotReduced",
    "noSections",
    "isDefaultBPM",
    "emptySoloSection",
    "noExpert",
    "emptyFlexLane",
  ],
} as const;

/** code → group, for ingest classification and validation. */
export const ISSUE_GROUP_BY_CODE: Record<string, IssueGroup> = Object.fromEntries(
  (Object.entries(ISSUE_CODES) as Array<[IssueGroup, readonly string[]]>).flatMap(
    ([group, codes]) => codes.map((code) => [code, group] as const),
  ),
);

/** Problem severity (red/orange/yellow in the UI). NOT derivable from `group` — a missing album
 *  image is a folder issue but not an error — so it's a curated static classification the API serves
 *  and the client only colors by. */
export const ISSUE_SEVERITIES = ["error", "warning", "info"] as const;
export type IssueSeverity = (typeof ISSUE_SEVERITIES)[number];

// Only genuinely broken / unloadable / ambiguous charts are "error"; real-but-playable problems are
// "warning"; cosmetic + per-note nitpicks (the long tail) default to "info". Tune per code here.
const ISSUE_SEVERITY_OVERRIDES: Record<string, IssueSeverity> = {
  invalidChart: "error",
  invalidIni: "error",
  invalidAudio: "error",
  multipleChart: "error",
  badVideo: "warning",
  noAlbumArt: "warning",
  badAlbumArt: "warning",
  badIniLine: "warning",
  multipleIniFiles: "warning",
  multipleAudio: "warning",
  multipleVideo: "warning",
  missingValue: "warning",
  invalidValue: "warning",
  difficultyForbiddenNote: "warning",
  misalignedTimeSignature: "warning",
  brokenNote: "warning",
  invalidChord: "warning",
};

/** code → severity (everything not overridden is "info"). */
export const ISSUE_SEVERITY_BY_CODE: Record<string, IssueSeverity> = Object.fromEntries(
  Object.keys(ISSUE_GROUP_BY_CODE).map((code) => [
    code,
    ISSUE_SEVERITY_OVERRIDES[code] ?? "info",
  ]),
);

/** Flat `{ code, group, severity }` list for `/config` — drives the client's issue filter UI. */
export const ISSUE_CODE_CONFIG: ReadonlyArray<{
  code: string;
  group: IssueGroup;
  severity: IssueSeverity;
}> = Object.entries(ISSUE_GROUP_BY_CODE).map(([code, group]) => ({
  code,
  group,
  severity: ISSUE_SEVERITY_BY_CODE[code],
}));

/** One aggregated problem on a chart: a code, its group + severity, how many times it occurs, and a
 *  sample detail string (enchor's raw English — a fallback; the client renders `issue.<code>`). */
export const chartIssueSchema = z.object({
  code: z.string(),
  group: z.enum(ISSUE_GROUPS),
  severity: z.enum(ISSUE_SEVERITIES),
  count: z.number().int(),
  sample: z.string().nullable(),
});
export type ChartIssueDto = z.infer<typeof chartIssueSchema>;
