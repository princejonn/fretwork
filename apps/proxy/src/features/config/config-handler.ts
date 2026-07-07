import { type ConfigResponse, ISSUE_CODE_CONFIG } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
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
import type { ServerHandler } from "../../types/context.js";

const byDisplayOrder = <T extends { displayOrder: number }>(rows: T[]): T[] =>
  [...rows].sort((a, b) => a.displayOrder - b.displayOrder);

/**
 * `GET /config` — the bootstrap payload that drives the client's whole
 * filter/preference UI from the seeded lookup tables (the client hardcodes
 * nothing). Returns clean DTOs (no lindorm ids / version / timestamps).
 */
export const configHandler: ServerHandler = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  // One cold read per lookup table — fan them out rather than serializing.
  const [
    instruments,
    difficulties,
    drumTypes,
    variants,
    setlistRoles,
    setlistCategories,
    flags,
    sortOptions,
  ] = await Promise.all([
    proteus.repository(Instrument).find({}).then(byDisplayOrder),
    proteus.repository(Difficulty).find({}).then(byDisplayOrder),
    proteus.repository(DrumType).find({}).then(byDisplayOrder),
    proteus.repository(Variant).find({}).then(byDisplayOrder),
    proteus.repository(SetlistRole).find({}).then(byDisplayOrder),
    proteus.repository(SetlistCategory).find({}).then(byDisplayOrder),
    proteus.repository(FilterFlag).find({}).then(byDisplayOrder),
    proteus.repository(SortOption).find({}).then(byDisplayOrder),
  ]);

  const body: ConfigResponse = {
    instruments: instruments.map(({ key, label, displayOrder, family, iconUrl }) => ({
      key,
      label,
      displayOrder,
      family,
      iconUrl,
    })),
    difficulties: difficulties.map(({ key, label, displayOrder }) => ({
      key,
      label,
      displayOrder,
    })),
    drumTypes: drumTypes.map(({ key, label, displayOrder }) => ({
      key,
      label,
      displayOrder,
    })),
    variants: variants.map(({ key, label, displayOrder }) => ({
      key,
      label,
      displayOrder,
    })),
    setlistRoles: setlistRoles.map(({ key, label, displayOrder }) => ({
      key,
      label,
      displayOrder,
    })),
    setlistCategories: setlistCategories.map(({ key, label, displayOrder }) => ({
      key,
      label,
      displayOrder,
    })),
    flags: flags.map(({ key, label, displayOrder, group, appliesTo }) => ({
      key,
      label,
      displayOrder,
      group,
      appliesTo,
    })),
    sortOptions: sortOptions.map(({ key, label, displayOrder, defaultDirection }) => ({
      key,
      label,
      displayOrder,
      defaultDirection,
    })),
    // Issue codes are a static constant (not a seeded table) — no label; the client i18n-translates.
    issueCodes: ISSUE_CODE_CONFIG.map(({ code, group, severity }) => ({
      code,
      group,
      severity,
    })),
  };

  return { body };
};
