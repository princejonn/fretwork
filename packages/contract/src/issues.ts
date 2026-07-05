import { z } from "zod";

/** Which enchor array a code came from — the client's display grouping for the problem list. */
export const ISSUE_GROUPS = ["folder", "metadata", "note"] as const;
export type IssueGroup = (typeof ISSUE_GROUPS)[number];

/**
 * Canonical chart-issue codes, grouped. Harvested from enchor's `folderIssues` / `metadataIssues` /
 * `notesData.chartIssues` arrays. The client translates each code via i18n (`issue.<code>`) — the
 * proxy stores/serves codes only, never labels. This is the DOCUMENTED set, not a hard gate: ingest
 * stores an unseen code too (and logs it) so nothing is lost; add stragglers here + in client i18n.
 */
export const ISSUE_CODES: Record<IssueGroup, readonly string[]> = {
  folder: ["albumArtSize", "invalidIni", "multipleIniFiles", "badVideo", "noAlbumArt"],
  metadata: ["missingValue", "extraValue"],
  note: [
    "badSustainGap",
    "emptyStarPower",
    "difficultyForbiddenNote",
    "babySustain",
    "noSections",
    "badEndEvent",
    "misalignedTimeSignature",
    "smallLeadingSilence",
    "difficultyNotReduced",
    "noStarPower",
    "emptySoloSection",
    "brokenNote",
  ],
} as const;

/** code → group, for ingest classification and validation. */
export const ISSUE_GROUP_BY_CODE: Record<string, IssueGroup> = Object.fromEntries(
  (Object.entries(ISSUE_CODES) as Array<[IssueGroup, readonly string[]]>).flatMap(
    ([group, codes]) => codes.map((code) => [code, group] as const),
  ),
);

/** Flat `{ code, group }` list for `/config` — drives the client's issue filter UI. */
export const ISSUE_CODE_CONFIG: ReadonlyArray<{ code: string; group: IssueGroup }> =
  Object.entries(ISSUE_GROUP_BY_CODE).map(([code, group]) => ({ code, group }));

/** One aggregated problem on a chart: a code, its group, how many times it occurs, and a sample
 *  detail string (enchor's raw English — a fallback; the client renders `issue.<code>` for the label). */
export const chartIssueSchema = z.object({
  code: z.string(),
  group: z.enum(ISSUE_GROUPS),
  count: z.number().int(),
  sample: z.string().nullable(),
});
export type ChartIssueDto = z.infer<typeof chartIssueSchema>;
