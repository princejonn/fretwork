import {
  useCollectionSongs,
  useFetchSongCharts,
  type BulkCollectionKind,
  type CollectionSong,
} from "@fretwork/api-client";
import { pickBestChart } from "@fretwork/platform";
import { useCallback, useMemo, useState } from "react";
import { useSettings } from "../hooks/use-settings";
import { useInstalledLibrary } from "../library/LibraryProvider";
import { useDownload } from "./DownloadProvider";

export interface BulkDownload {
  /** Download capability present (desktop) — the button shows only when true. */
  available: boolean;
  /** Still enumerating the collection's songs (count not final yet). */
  loading: boolean;
  /** Songs that would actually download: a chart clears the user's required filter AND the song isn't
   *  already installed locally. This is the number shown on the button. */
  count: number;
  /** A bulk download is currently running. */
  downloading: boolean;
  /** Download every counted song's best chart. Resolves when the batch settles. */
  start: () => Promise<void>;
}

/**
 * Bulk download for a collection (album/artist/setlist — genre is excluded). Enumerates the whole
 * collection, then counts the songs worth downloading: a valid per-user chart pick AND not already in
 * the local library. `start` re-fetches the FULL charts (list DTOs omit download URLs) for exactly
 * those songs, re-picks, and hands them to the download manager (concurrency-capped, one rescan). The
 * count auto-updates after a download since the rescan flips those songs to "owned".
 */
export const useBulkDownload = (kind: BulkCollectionKind, id: string): BulkDownload => {
  const { available, downloadMany } = useDownload();
  const { settings } = useSettings();
  const { isSongOwned } = useInstalledLibrary();
  const fetchCharts = useFetchSongCharts();
  const songs = useCollectionSongs(kind, id, available);
  const [downloading, setDownloading] = useState(false);

  const candidates = useMemo<CollectionSong[]>(
    () =>
      (songs.data ?? []).filter(
        (s) =>
          pickBestChart(s.charts, settings) &&
          !isSongOwned({ id: s.id, charts: s.charts }),
      ),
    [songs.data, settings, isSongOwned],
  );

  const start = useCallback(async () => {
    if (!candidates.length) return;
    setDownloading(true);
    try {
      const manifests = await fetchCharts(candidates.map((s) => s.id));
      const entries = manifests.flatMap((m) => {
        const chart = pickBestChart(m.charts, settings);
        if (!chart) return [];
        return [
          {
            song: { id: m.id, name: m.name, artist: m.artist },
            chart: {
              id: chart.id,
              downloadUrl: chart.downloadUrl,
              videoDownloadUrl: chart.videoDownloadUrl,
              authors: chart.authors,
              flags: chart.flags,
              contentKey: chart.contentKey,
            },
          },
        ];
      });
      await downloadMany(entries);
    } finally {
      setDownloading(false);
    }
  }, [candidates, fetchCharts, settings, downloadMany]);

  return {
    available,
    loading: available && songs.isLoading,
    count: candidates.length,
    downloading,
    start,
  };
};
