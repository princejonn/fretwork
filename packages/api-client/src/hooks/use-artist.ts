import type { AlbumsResponse, BrowseArtist, GenresResponse } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { requiredKey, requiredQuery, type RequiredParams } from "./browse-params";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/artists/:id` — one artist. */
export const useArtist = (id: string): UseQueryResult<BrowseArtist> =>
  useDetailQuery(["artist", id], `/v1/artists/${id}`, !!id);

/** `GET /v1/artists/:id/albums` — this artist's albums (opinionated-browse filtered). */
export const useArtistAlbums = (
  id: string,
  required: RequiredParams = {},
): UseQueryResult<AlbumsResponse> =>
  useDetailQuery(
    ["artist", id, "albums", ...requiredKey(required)],
    `/v1/artists/${id}/albums`,
    !!id,
    requiredQuery(required),
  );

/** `GET /v1/artists/:id/genres` — genres this artist has songs in (opinionated-browse filtered). */
export const useArtistGenres = (
  id: string,
  required: RequiredParams = {},
): UseQueryResult<GenresResponse> =>
  useDetailQuery(
    ["artist", id, "genres", ...requiredKey(required)],
    `/v1/artists/${id}/genres`,
    !!id,
    requiredQuery(required),
  );
