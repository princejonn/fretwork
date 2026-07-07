import { z } from "zod";

/** Base shape every config dropdown row shares. */
export const configLookupSchema = z.object({
  key: z.string(),
  label: z.string(),
  displayOrder: z.number(),
});

export type ConfigLookup = z.infer<typeof configLookupSchema>;

export const configInstrumentSchema = configLookupSchema.extend({
  family: z.string(),
  iconUrl: z.string().nullable(),
});

export const configFlagSchema = configLookupSchema.extend({
  group: z.string(),
  appliesTo: z.string(),
});

export const configSortOptionSchema = configLookupSchema.extend({
  defaultDirection: z.string(),
});

/** Issue codes carry NO label — the client translates each via i18n (`issue.<code>`). The code, its
 *  group (folder/metadata/note), and a curated `severity` (error/warning/info) the client colors by. */
export const configIssueCodeSchema = z.object({
  code: z.string(),
  group: z.string(),
  severity: z.string(),
});

/** `GET /config` — one bootstrap payload driving the whole filter/preference UI. */
export const configResponseSchema = z.object({
  instruments: z.array(configInstrumentSchema),
  difficulties: z.array(configLookupSchema),
  drumTypes: z.array(configLookupSchema),
  variants: z.array(configLookupSchema),
  setlistRoles: z.array(configLookupSchema),
  setlistCategories: z.array(configLookupSchema),
  flags: z.array(configFlagSchema),
  sortOptions: z.array(configSortOptionSchema),
  issueCodes: z.array(configIssueCodeSchema),
});

export type ConfigResponse = z.infer<typeof configResponseSchema>;
