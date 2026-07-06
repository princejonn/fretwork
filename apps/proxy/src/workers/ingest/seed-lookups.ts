import type { IProteusSource } from "@lindorm/proteus";
import {
  Difficulty,
  DrumType,
  FilterFlag,
  Instrument,
  SetlistCategory,
  SetlistRole,
  SortOption,
  Variant,
} from "../../proteus/postgres/entities/index.js";
import {
  DIFFICULTIES,
  DRUM_TYPES,
  FILTER_FLAGS,
  INSTRUMENTS,
  SETLIST_CATEGORIES,
  SETLIST_ROLES,
  SORT_OPTIONS,
  VARIANTS,
} from "./lookups.js";

const instrumentIcon = (key: string): string =>
  `https://static.enchor.us/instrument-${key}.png`;

/**
 * Seed the static config lookups (docs/21 §3a) — idempotent find-or-create by
 * `key`, so it's safe to run on every boot. `source` must be connected + set up.
 */
export const seedLookups = async (source: IProteusSource): Promise<void> => {
  const instruments = source.repository(Instrument);
  for (const [order, row] of INSTRUMENTS.entries()) {
    await instruments.findOneOrSave(
      { key: row.key },
      {
        key: row.key,
        label: row.label,
        family: row.family,
        iconUrl: instrumentIcon(row.key),
        displayOrder: order,
      },
    );
  }

  const difficulties = source.repository(Difficulty);
  for (const [order, row] of DIFFICULTIES.entries()) {
    await difficulties.findOneOrSave(
      { key: row.key },
      { key: row.key, label: row.label, displayOrder: order },
    );
  }

  const drumTypes = source.repository(DrumType);
  for (const [order, row] of DRUM_TYPES.entries()) {
    await drumTypes.findOneOrSave(
      { key: row.key },
      { key: row.key, label: row.label, displayOrder: order },
    );
  }

  const variants = source.repository(Variant);
  for (const [order, row] of VARIANTS.entries()) {
    await variants.findOneOrSave(
      { key: row.key },
      { key: row.key, label: row.label, displayOrder: order },
    );
  }

  // upsert (not findOneOrSave) so re-seeding UPDATES displayOrder/label on existing rows — the role
  // order drives the setlist detail's role sections, so a reorder here must take effect on re-seed.
  // (The other lookups above are insert-only; switch them the same way if their order/labels change.)
  const setlistRoles = source.repository(SetlistRole);
  for (const [order, row] of SETLIST_ROLES.entries()) {
    await setlistRoles.upsert(
      setlistRoles.create({ key: row.key, label: row.label, displayOrder: order }),
      { conflictOn: ["key"] },
    );
  }

  const setlistCategories = source.repository(SetlistCategory);
  for (const [order, row] of SETLIST_CATEGORIES.entries()) {
    await setlistCategories.findOneOrSave(
      { key: row.key },
      { key: row.key, label: row.label, displayOrder: order },
    );
  }

  const sortOptions = source.repository(SortOption);
  for (const [order, row] of SORT_OPTIONS.entries()) {
    await sortOptions.findOneOrSave(
      { key: row.key },
      {
        key: row.key,
        label: row.label,
        defaultDirection: row.defaultDirection,
        displayOrder: order,
      },
    );
  }

  const filterFlags = source.repository(FilterFlag);
  for (const [order, row] of FILTER_FLAGS.entries()) {
    await filterFlags.findOneOrSave(
      { key: row.key },
      {
        key: row.key,
        label: row.label,
        group: row.group,
        appliesTo: row.appliesTo,
        displayOrder: order,
      },
    );
  }
};
