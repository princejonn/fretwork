import {
  useFetchAvailableLibraryLyrics,
  useFetchLibraryLyrics,
} from "@fretwork/api-client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSettings } from "../hooks/use-settings";
import { usePlatform } from "../platform/platform-context";
import { useInstalledLibrary, type LibraryEntry } from "./LibraryProvider";

export interface LyricsOutcome {
  /** Charts actually written. */
  changed: number;
  /** Charts we tried. `changed < attempted` ⇒ some writes failed or were refused. */
  attempted: number;
  failed: boolean;
}

export interface LibraryLyricsValue {
  /** The host can inject (desktop). Web has no `lyricsInjector`, so every action stays hidden. */
  available: boolean;
  /** Installed charts we can ACTUALLY add lyrics to — the proxy has CONFIRMED it holds usable lyrics for
   *  each. Hidden at zero: never offer a fix we can't make. */
  fixable: number;
  /** Charts WE injected into — the catalog says they ship without lyrics, but the local copy has them.
   *  What "re-apply at the current offset" and "remove" operate on. */
  injected: number;
  busy: boolean;
  /** Inject into the fixable charts, at each chart's offset. */
  addLyrics: () => Promise<LyricsOutcome>;
  /** Re-inject the charts we already did, at the CURRENT offset — how a bad offset is corrected.
   *  Injection is idempotent (it replaces its own previous output), so this simply rewrites them. */
  reapplyLyrics: () => Promise<LyricsOutcome>;
  /** Strip the lyrics we added. The host REFUSES any vocals track carrying a real melody (a charter's),
   *  so this can never destroy someone's charted vocals. */
  removeLyrics: () => Promise<LyricsOutcome>;
}

/**
 * Add / re-time / remove lyrics on the charts the user owns.
 *
 * ⚠ **LRC timing does not match a chart's audio.** LRCLIB times lyrics against the COMMERCIAL recording;
 * a Clone Hero chart's audio is a different rip, so the words land **2–6 s early — by a different amount
 * per chart**. No automatic correction exists: the only reliable signal is a vocals stem, and the charts
 * that lack lyrics are precisely the ones that lack a stem (Guitar Hero rips). So, like Bridge, the user
 * nudges it — `Settings.lyricsOffsetMs`, overridable per chart in `Settings.lyricsOffsets` — and
 * {@link LibraryLyricsValue.reapplyLyrics} makes that iterable: tune, re-apply, listen, repeat.
 *
 * Two hard rules, enforced here (main is deliberately dumb):
 *  - **Never touch a chart that has its own lyrics.** Injection REPLACES the notes file's lyric events.
 *  - **Only ever re-apply/remove OUR OWN injections** — identified by the catalog saying the chart ships
 *    without lyrics while the local copy has them.
 */
export const useLibraryLyrics = (): LibraryLyricsValue => {
  const { lyricsInjector } = usePlatform();
  const { entries, rescan } = useInstalledLibrary();
  const { settings } = useSettings();
  const fetchLyrics = useFetchLibraryLyrics();
  const fetchAvailable = useFetchAvailableLibraryLyrics();
  const [busy, setBusy] = useState(false);
  /** Song ids the proxy has confirmed it can serve injectable lyrics for. */
  const [servable, setServable] = useState<ReadonlySet<string>>(new Set());

  const offsetFor = useCallback(
    (e: LibraryEntry): number =>
      (e.contentKey ? settings.lyricsOffsets[e.contentKey] : undefined) ??
      settings.lyricsOffsetMs,
    [settings.lyricsOffsets, settings.lyricsOffsetMs],
  );

  // Charts we could ADD to: matched to a catalog song, carrying no lyrics of their own.
  const candidates = useMemo(
    () => entries.filter((e) => e.songId != null && !e.hasLyrics),
    [entries],
  );

  // Charts WE injected: the catalog says the chart ships WITHOUT lyrics, yet the local file has them.
  // A chart the charter gave lyrics to has `catalogHasLyrics === true` and is never in this set.
  const injectedEntries = useMemo(
    () =>
      entries.filter(
        (e) => e.songId != null && e.hasLyrics && e.catalogHasLyrics === false,
      ),
    [entries],
  );

  // Keyed on the CONTENT of the id set, not the array identity — a re-scan rebuilds `entries` every time.
  const candidateKey = useMemo(
    () => [...new Set(candidates.map((c) => c.songId as string))].sort().join(","),
    [candidates],
  );
  const candidateSongIds = useMemo(
    () => (candidateKey ? candidateKey.split(",") : []),
    [candidateKey],
  );

  // Ids only — counting via the full lyrics endpoint would haul every LRC blob across on page load.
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

  /** Fetch each target's LRC and write it, at that chart's offset. Shared by add + re-apply. */
  const injectInto = useCallback(
    async (targets: LibraryEntry[]): Promise<LyricsOutcome> => {
      if (!lyricsInjector || targets.length === 0) {
        return { changed: 0, attempted: 0, failed: false };
      }
      setBusy(true);
      try {
        const songIds = [...new Set(targets.map((t) => t.songId as string))];
        const lyrics = await fetchLyrics(songIds);
        const bySong = new Map(lyrics.map((l) => [l.songId, l.syncedLyrics]));

        const requests = targets.flatMap((t) => {
          const lrc = bySong.get(t.songId as string);
          return lrc ? [{ path: t.path, lrc, offsetMs: offsetFor(t) }] : [];
        });
        if (requests.length === 0) return { changed: 0, attempted: 0, failed: false };

        const results = await lyricsInjector.inject(requests);
        rescan();
        return {
          changed: results.filter((r) => r.injected).length,
          attempted: requests.length,
          failed: false,
        };
      } catch {
        return { changed: 0, attempted: 0, failed: true };
      } finally {
        setBusy(false);
      }
    },
    [lyricsInjector, fetchLyrics, offsetFor, rescan],
  );

  const addLyrics = useCallback(
    () => injectInto(fixableCharts),
    [injectInto, fixableCharts],
  );

  const reapplyLyrics = useCallback(
    () => injectInto(injectedEntries),
    [injectInto, injectedEntries],
  );

  const removeLyrics = useCallback(async (): Promise<LyricsOutcome> => {
    if (!lyricsInjector || injectedEntries.length === 0) {
      return { changed: 0, attempted: 0, failed: false };
    }
    setBusy(true);
    try {
      const results = await lyricsInjector.remove(injectedEntries.map((e) => e.path));
      rescan();
      return {
        changed: results.filter((r) => r.removed).length,
        attempted: injectedEntries.length,
        failed: false,
      };
    } catch {
      return { changed: 0, attempted: 0, failed: true };
    } finally {
      setBusy(false);
    }
  }, [lyricsInjector, injectedEntries, rescan]);

  return {
    available: Boolean(lyricsInjector),
    fixable: fixableCharts.length,
    injected: injectedEntries.length,
    busy,
    addLyrics,
    reapplyLyrics,
    removeLyrics,
  };
};
