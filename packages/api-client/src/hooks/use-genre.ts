import type {
  AlbumsResponse,
  ArtistsResponse,
  BrowseGenre,
  SongsResponse,
} from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/genres/:id` — one genre. */
export const useGenre = (id: string): UseQueryResult<BrowseGenre> =>
  useDetailQuery(["genre", id], `/v1/genres/${id}`, !!id);

/** `GET /v1/genres/:id/artists` — artists with a song in this genre. */
export const useGenreArtists = (id: string): UseQueryResult<ArtistsResponse> =>
  useDetailQuery(["genre", id, "artists"], `/v1/genres/${id}/artists`, !!id);

/** `GET /v1/genres/:id/albums` — albums with a song in this genre. */
export const useGenreAlbums = (id: string): UseQueryResult<AlbumsResponse> =>
  useDetailQuery(["genre", id, "albums"], `/v1/genres/${id}/albums`, !!id);

/** `GET /v1/genres/:id/songs` — songs in this genre. */
export const useGenreSongs = (id: string): UseQueryResult<SongsResponse> =>
  useDetailQuery(["genre", id, "songs"], `/v1/genres/${id}/songs`, !!id);
