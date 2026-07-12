import {
  libraryResolveRequestSchema,
  type LibraryResolveResponse,
} from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { resolveLibrary } from "../queries/resolve-library.js";

/**
 * `POST /v1/library/resolve` — take a desktop scan manifest ([{contentKey, md5, name, artist}]) and
 * return which catalog songs/charts the local library owns (exact content/md5 match + trigram
 * name-fallback for the content-misses). Public; the client merges the ids with its own inline
 * content-key match to flag "installed".
 */
export const resolveLibraryHandler: ServerHandler<
  typeof libraryResolveRequestSchema,
  LibraryResolveResponse
> = async (ctx) => {
  if (!ctx.db)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  return { body: await resolveLibrary(ctx.db, ctx.data.charts) };
};
