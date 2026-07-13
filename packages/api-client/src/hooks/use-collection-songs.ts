import type {
  SetlistSongsResponse,
  SongCardChart,
  SongsResponse,
} from "@fretwork/contract";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useApiClient } from "../provider";

/** Which collection a bulk download spans. Genre is deliberately excluded (too broad). */
export type BulkCollectionKind = "album" | "artist" | "setlist";

/** A song reduced to what bulk download needs: `id` + display + narrow `charts` (enough for the
 *  client-side chart pick and the owned/installed check). */
export interface CollectionSong {
  id: string;
  name: string;
  artist: string;
  charts: SongCardChart[];
}

/** The server's max page size — enumerate a whole collection in the fewest round-trips. */
const PAGE = 200;
/** Hard stop so a bad `hasMore` can never loop forever (200 × 100 = 20k songs is far above any real
 *  album/artist/setlist). */
const MAX_PAGES = 100;

/**
 * Enumerate EVERY song in a collection (album/artist/setlist) — backs the bulk-download count and
 * trigger. Pages the collection's songs endpoint to exhaustion (a page caps at 200). Setlist entries
 * the catalog lacks (`matched` false / no `songId`) are skipped — they have no chart to download.
 * Disabled until `enabled` (e.g. the download capability is present and the id is known); one cached
 * result per collection.
 */
export const useCollectionSongs = (
  kind: BulkCollectionKind,
  id: string,
  enabled = true,
): UseQueryResult<CollectionSong[]> => {
  const client = useApiClient();
  return useQuery({
    queryKey: ["collection-songs", kind, id],
    enabled: enabled && !!id,
    queryFn: async () => {
      const out: CollectionSong[] = [];
      for (let page = 1; page <= MAX_PAGES; page++) {
        if (kind === "setlist") {
          const res = (
            await client.get<SetlistSongsResponse>(`/v1/setlists/${id}/songs`, {
              query: { page, pageSize: PAGE },
            })
          ).data;
          for (const item of res.data) {
            if (item.matched && item.songId) {
              out.push({
                id: item.songId,
                name: item.name,
                artist: item.artist,
                charts: item.charts,
              });
            }
          }
          if (!res.data.length || !res.hasMore) break;
        } else {
          const res = (
            await client.get<SongsResponse>(`/v1/${kind}s/${id}/songs`, {
              query: { page, pageSize: PAGE },
            })
          ).data;
          for (const s of res.data) {
            out.push({ id: s.id, name: s.name, artist: s.artist, charts: s.charts });
          }
          if (!res.data.length || !res.hasMore) break;
        }
      }
      return out;
    },
  });
};
