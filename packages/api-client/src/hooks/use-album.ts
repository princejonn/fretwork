import type { BrowseAlbum } from "@fretwork/contract";
import type { UseQueryResult } from "@tanstack/react-query";
import { useDetailQuery } from "./use-detail";

/** `GET /v1/albums/:id` — one album. (No tracklist sub-list endpoint yet.) */
export const useAlbum = (id: string): UseQueryResult<BrowseAlbum> =>
  useDetailQuery(["album", id], `/v1/albums/${id}`, !!id);
