import type { ConfigResponse } from "@fretwork/contract";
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

  const instruments = byDisplayOrder(await proteus.repository(Instrument).find({}));
  const difficulties = byDisplayOrder(await proteus.repository(Difficulty).find({}));
  const drumTypes = byDisplayOrder(await proteus.repository(DrumType).find({}));
  const variants = byDisplayOrder(await proteus.repository(Variant).find({}));
  const setlistRoles = byDisplayOrder(await proteus.repository(SetlistRole).find({}));
  const setlistCategories = byDisplayOrder(
    await proteus.repository(SetlistCategory).find({}),
  );
  const flags = byDisplayOrder(await proteus.repository(FilterFlag).find({}));
  const sortOptions = byDisplayOrder(await proteus.repository(SortOption).find({}));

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
  };

  return { body };
};
