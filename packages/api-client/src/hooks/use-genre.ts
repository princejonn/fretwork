import type {
  AlbumsResponse,
  ArtistsResponse,
  BrowseGenre,
  SongsResponse,
} from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { requiredKey, requiredQuery, type RequiredParams } from "./browse-params";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/genres/:id` — one genre. */
export const useGenre = (id: string): UseQueryResult<BrowseGenre> =>
  useDetailQuery(["genre", id], `/v1/genres/${id}`, !!id);

/** `GET /v1/genres/:id/artists` — artists with a song in this genre (opinionated-browse filtered). */
export const useGenreArtists = (
  id: string,
  required: RequiredParams = {},
): UseQueryResult<ArtistsResponse> =>
  useDetailQuery(
    ["genre", id, "artists", ...requiredKey(required)],
    `/v1/genres/${id}/artists`,
    !!id,
    requiredQuery(required),
  );

/** `GET /v1/genres/:id/albums` — albums with a song in this genre (opinionated-browse filtered). */
export const useGenreAlbums = (
  id: string,
  required: RequiredParams = {},
): UseQueryResult<AlbumsResponse> =>
  useDetailQuery(
    ["genre", id, "albums", ...requiredKey(required)],
    `/v1/genres/${id}/albums`,
    !!id,
    requiredQuery(required),
  );

/** `GET /v1/genres/:id/songs` — songs in this genre (opinionated-browse filtered). */
export const useGenreSongs = (
  id: string,
  required: RequiredParams = {},
): UseQueryResult<SongsResponse> =>
  useDetailQuery(
    ["genre", id, "songs", ...requiredKey(required)],
    `/v1/genres/${id}/songs`,
    !!id,
    requiredQuery(required),
  );
