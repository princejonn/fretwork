import type { BrowseAlbum, SongsResponse } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { requiredKey, requiredQuery, type RequiredParams } from "./browse-params";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/albums/:id` — one album. */
export const useAlbum = (id: string): UseQueryResult<BrowseAlbum> =>
  useDetailQuery(["album", id], `/v1/albums/${id}`, !!id);

/** `GET /v1/albums/:id/songs` — the album's tracklist (opinionated-browse filtered). */
export const useAlbumSongs = (
  id: string,
  required: RequiredParams = {},
): UseQueryResult<SongsResponse> =>
  useDetailQuery(
    ["album", id, "songs", ...requiredKey(required)],
    `/v1/albums/${id}/songs`,
    !!id,
    requiredQuery(required),
  );
