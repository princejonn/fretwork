import type { BrowseAlbum, SongsResponse } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/albums/:id` — one album. */
export const useAlbum = (id: string): UseQueryResult<BrowseAlbum> =>
  useDetailQuery(["album", id], `/v1/albums/${id}`, !!id);

/** `GET /v1/albums/:id/songs` — the album's tracklist. */
export const useAlbumSongs = (id: string): UseQueryResult<SongsResponse> =>
  useDetailQuery(["album", id, "songs"], `/v1/albums/${id}/songs`, !!id);
