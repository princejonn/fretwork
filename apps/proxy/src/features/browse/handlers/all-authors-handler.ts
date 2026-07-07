import type { AllAuthorsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Author } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";

/** Charters below this many charts aren't worth a priority slot — filtered out of the picker. */
const MIN_CHARTS = 10;

/**
 * `GET /v1/authors-all` — every author (charter) with at least {@link MIN_CHARTS} charts, flat +
 * unpaginated, ordered by chartCount. The settings author-priority picker loads this once and
 * filters/sorts client-side; the route caches it for a day (the set is small + changes slowly). A
 * dedicated path (not `/v1/authors/all`, which would collide with the `:authorId` route).
 */
export const allAuthorsHandler: ServerHandler = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const authors = await proteus
    .repository(Author)
    .find(
      { chartCount: { $gte: MIN_CHARTS } },
      { order: { chartCount: "DESC", id: "ASC" } },
    );

  const body: AllAuthorsResponse = authors.map((a) => ({
    id: a.id,
    name: a.name,
    chartCount: a.chartCount,
    isOfficial: a.isOfficial,
  }));
  return { body };
};
