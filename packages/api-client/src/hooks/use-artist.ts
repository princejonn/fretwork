import type { AlbumsResponse, BrowseArtist, GenresResponse } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/artists/:id` — one artist. */
export const useArtist = (id: string): UseQueryResult<BrowseArtist> =>
  useDetailQuery(["artist", id], `/v1/artists/${id}`, !!id);

/** `GET /v1/artists/:id/albums` — this artist's albums. */
export const useArtistAlbums = (id: string): UseQueryResult<AlbumsResponse> =>
  useDetailQuery(["artist", id, "albums"], `/v1/artists/${id}/albums`, !!id);

/** `GET /v1/artists/:id/genres` — genres this artist has songs in. */
export const useArtistGenres = (id: string): UseQueryResult<GenresResponse> =>
  useDetailQuery(["artist", id, "genres"], `/v1/artists/${id}/genres`, !!id);
