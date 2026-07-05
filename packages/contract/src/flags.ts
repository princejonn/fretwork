import { z } from "zod";

/** The 10 boolean chart flags (camelCase). `/config/flags` supplies their labels/grouping.
 *  Chart problems are NOT a flag — they're the `ChartIssue` relation (see `issues.ts`). */
export const FLAG_KEYS = [
  "hasSoloSections",
  "hasForcedNotes",
  "hasOpenNotes",
  "hasTapNotes",
  "hasLyrics",
  "hasVocals",
  "hasFlexLanes",
  "has2xKick",
  "hasVideoBackground",
  "modchart",
] as const;

export type FlagKey = (typeof FLAG_KEYS)[number];

/** Request filter flags — tri-state: true/false filter, null/omitted ignores. */
export const flagFilterSchema = z.object({
  hasSoloSections: z.boolean().nullish(),
  hasForcedNotes: z.boolean().nullish(),
  hasOpenNotes: z.boolean().nullish(),
  hasTapNotes: z.boolean().nullish(),
  hasLyrics: z.boolean().nullish(),
  hasVocals: z.boolean().nullish(),
  hasFlexLanes: z.boolean().nullish(),
  has2xKick: z.boolean().nullish(),
  hasVideoBackground: z.boolean().nullish(),
  modchart: z.boolean().nullish(),
});

export type FlagFilter = z.infer<typeof flagFilterSchema>;

/** A chart's actual flag values (response). */
export const chartFlagsSchema = z.object({
  hasSoloSections: z.boolean(),
  hasForcedNotes: z.boolean(),
  hasOpenNotes: z.boolean(),
  hasTapNotes: z.boolean(),
  hasLyrics: z.boolean(),
  hasVocals: z.boolean(),
  hasFlexLanes: z.boolean(),
  has2xKick: z.boolean(),
  hasVideoBackground: z.boolean(),
  modchart: z.boolean(),
});

export type ChartFlags = z.infer<typeof chartFlagsSchema>;
