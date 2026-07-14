import {
  useFetchAvailableLibraryLyrics,
  useFetchLibraryLyrics,
} from "@fretwork/api-client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePlatform } from "../platform/platform-context";
import { useInstalledLibrary } from "./LibraryProvider";

export interface AddLyricsOutcome {
  /** Charts we actually wrote lyrics into. */
  injected: number;
  /** Charts we tried. `injected < attempted` ⇒ some writes failed. */
  attempted: number;
  /** The lookup or the injection blew up entirely. */
  failed: boolean;
}

export interface LibraryLyricsValue {
  /** The host can inject (desktop). Web has no `lyricsInjector`, so the action stays hidden. */
  available: boolean;
  /** Installed charts we can ACTUALLY add lyrics to — the proxy has confirmed it holds usable lyrics for
   *  each one. This is the number the UI shows, and the action is hidden at zero: never offer something
   *  we can't deliver. */
  fixable: number;
  busy: boolean;
  /** Write the lyrics into the fixable charts on disk, then re-scan. */
  addLyrics: () => Promise<AddLyricsOutcome>;
}

/**
 * "Add lyrics to charts I already own" (Bridge's `ilsGetChartsMissing`). A chart only gets lyrics at
 * DOWNLOAD time, so a library built elsewhere — or downloaded before the feature existed — never gets
 * them. This closes that: scan → resolve → fetch the LRC → inject in place.
 *
 * **The count is what we can REALLY fix, not what we might.** LRCLIB covers ~41% of lyric-less songs, so
 * "candidate charts" wildly overstates it — a library can have 168 lyric-less charts and we hold lyrics
 * for none of them. So on load we ask `POST /v1/library/lyrics/available` (ids only, no LRC blobs) and
 * count only the confirmed ones; the action hides at zero rather than promising a fix we can't make.
 *
 * Two hard rules, both enforced here (main is deliberately dumb and does not re-check):
 *  - **Never touch a chart that has its own lyrics** (`hasLyrics`) — injection REPLACES the notes file's
 *    lyric events, so it would destroy the charter's work. In the PO's real library that's 1588 of 1756
 *    charts, so this gate is load-bearing, not theoretical.
 *  - Only charts matched to a catalog song can be looked up at all (`songId`).
 *
 * Injection is idempotent and moves the chart's md5 but NOT its `contentKey`, so the re-scan afterwards
 * still matches the catalog and "installed" badges survive.
 */
export const useLibraryLyrics = (): LibraryLyricsValue => {
  const { lyricsInjector } = usePlatform();
  const { entries, rescan } = useInstalledLibrary();
  const fetchLyrics = useFetchLibraryLyrics();
  const fetchAvailable = useFetchAvailableLibraryLyrics();
  const [busy, setBusy] = useState(false);
  /** Song ids the proxy has confirmed it can serve injectable lyrics for. */
  const [servable, setServable] = useState<ReadonlySet<string>>(new Set());

  // A chart is a candidate when it matched the catalog (so we can look it up) and has no lyrics of its
  // own (so we're adding, never overwriting). Candidacy is necessary but NOT sufficient — see `fixable`.
  const candidates = useMemo(
    () => entries.filter((e) => e.songId != null && !e.hasLyrics),
    [entries],
  );

  // Keyed on the CONTENT of the id set, not the array identity — a re-scan rebuilds `entries` every
  // time, so an identity-based dep would re-probe the proxy on every scan even when nothing changed.
  const candidateKey = useMemo(
    () => [...new Set(candidates.map((c) => c.songId as string))].sort().join(","),
    [candidates],
  );
  const candidateSongIds = useMemo(
    () => (candidateKey ? candidateKey.split(",") : []),
    [candidateKey],
  );

  // Ask which of the candidates we can actually serve. Ids only — counting via the full lyrics endpoint
  // would pull every LRC blob across on page load.
  useEffect(() => {
    if (!lyricsInjector || candidateSongIds.length === 0) {
      setServable(new Set());
      return;
    }
    let cancelled = false;
    void fetchAvailable(candidateSongIds)
      .then((ids) => {
        if (!cancelled) setServable(new Set(ids));
      })
      // A failed probe means we don't KNOW of any we can fix — so offer nothing, rather than a button
      // that dies on click.
      .catch(() => {
        if (!cancelled) setServable(new Set());
      });
    return () => {
      cancelled = true;
    };
  }, [lyricsInjector, candidateSongIds, fetchAvailable]);

  const fixableCharts = useMemo(
    () => candidates.filter((c) => servable.has(c.songId as string)),
    [candidates, servable],
  );

  const addLyrics = useCallback(async (): Promise<AddLyricsOutcome> => {
    if (!lyricsInjector || fixableCharts.length === 0) {
      return { injected: 0, attempted: 0, failed: false };
    }
    setBusy(true);
    try {
      const songIds = [...new Set(fixableCharts.map((c) => c.songId as string))];
      const lyrics = await fetchLyrics(songIds);
      const bySong = new Map(lyrics.map((l) => [l.songId, l.syncedLyrics]));

      const requests = fixableCharts.flatMap((c) => {
        const lrc = bySong.get(c.songId as string);
        return lrc ? [{ path: c.path, lrc }] : [];
      });
      if (requests.length === 0) return { injected: 0, attempted: 0, failed: false };

      const results = await lyricsInjector.inject(requests);
      const injected = results.filter((r) => r.injected).length;
      // Re-scan so `hasLyrics` flips and the count drops — the button reflects reality next render.
      rescan();
      return { injected, attempted: requests.length, failed: false };
    } catch {
      return { injected: 0, attempted: 0, failed: true };
    } finally {
      setBusy(false);
    }
  }, [lyricsInjector, fixableCharts, fetchLyrics, rescan]);

  return {
    available: Boolean(lyricsInjector),
    fixable: fixableCharts.length,
    busy,
    addLyrics,
  };
};
