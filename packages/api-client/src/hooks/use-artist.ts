import type {
  AlbumsResponse,
  BrowseArtist,
  GenresResponse,
  SongsResponse,
} from "@fretwork/contract";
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

/** `GET /v1/artists/:id/songs` — this artist's songs, paged (a prolific artist has many), opinionated-
 *  browse filtered. `keepPreviousData` behaviour rides `useDetailQuery`'s default; page/size are URL-
 *  driven by the caller. */
export const useArtistSongs = (
  id: string,
  required: RequiredParams = {},
  page = 1,
  pageSize = 100,
): UseQueryResult<SongsResponse> =>
  useDetailQuery(
    ["artist", id, "songs", page, pageSize, ...requiredKey(required)],
    `/v1/artists/${id}/songs`,
    !!id,
    { ...requiredQuery(required), page, pageSize },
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
