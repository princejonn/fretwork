import { useApiClient } from "@fretwork/api-client";
import type { LibraryChartMatch, LibraryResolveResponse } from "@fretwork/contract";
import type { ChartLike, ScanProgress, ScannedLibraryChart } from "@fretwork/platform";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type PropsWithChildren,
} from "react";
import { useSettings } from "../hooks/use-settings";
import { usePlatform } from "../platform/platform-context";

/** A catalog chart, reduced to the fields that decide "installed": its id (server-resolved match) plus
 *  the inline match keys. Satisfied by `SongChart` (id + md5 + contentKey) and the narrow card chart
 *  (contentKey only). */
export interface ChartForLibrary {
  id?: string;
  md5?: string | null;
  contentKey?: string;
}

/** A song, reduced to what ownership needs — its id (server-resolved) + its charts (inline match). */
export interface SongForLibrary {
  id?: string;
  charts?: ChartLike[];
}

/** One local chart in the library, with its catalog match (from the resolve endpoint). `songId` is set
 *  when matched (exact or trigram); `chartId` only for an exact content match. The desktop Library page
 *  renders these. */
export interface LibraryEntry extends ScannedLibraryChart {
  songId: string | null;
  chartId: string | null;
  /** Does the chart have lyrics **as published** (enchor's truth)? Null when only a trigram match.
   *
   *  Combined with the LOCAL file's `hasLyrics`, this is how we identify lyrics WE injected: the catalog
   *  says the chart ships without them but the local copy has them ⇒ ours. Needed because after injection
   *  a chart is otherwise indistinguishable from one that always had lyrics, so nothing could find them
   *  again to re-apply an offset or remove them. */
  catalogHasLyrics: boolean | null;
  /** Catalog authors of the matched chart (primary first) — for the preferred-author library filter.
   *  Null when the chart is unmatched / only trigram-matched (no single chart, so no authorship to judge). */
  authors: LibraryChartMatch["authors"] | null;
}

interface LibraryContextState {
  /** Every scanned local chart + its catalog match — the desktop Library page's data. */
  entries: LibraryEntry[];
  /** Inline match sets from the local scan (immediate, cover ~99%). */
  contentKeys: ReadonlySet<string>;
  md5s: ReadonlySet<string>;
  /** Server-resolved owned ids (adds the trigram-matched tail + authoritative chart ids). */
  ownedSongIds: ReadonlySet<string>;
  ownedChartIds: ReadonlySet<string>;
  /** A scan / resolve is in flight (desktop, first load / rescan). */
  scanning: boolean;
  /** Folders processed / total while a scan runs (for a progress bar); null when not scanning. */
  progress: ScanProgress | null;
  /** The last scan or resolve failed (e.g. the proxy was unreachable) — the UI shows a retry. */
  error: boolean;
}

interface LibraryContextFunctions {
  /** True when this catalog chart is in the local library — inline (md5/contentKey) OR the server's
   *  exact-match id. Always false on web (no scanner) / before the first scan finishes. */
  isChartInstalled: (chart: ChartForLibrary) => boolean;
  /** True when a song is owned — server-resolved (incl. the trigram tail) OR any of its charts installed. */
  isSongOwned: (song: SongForLibrary) => boolean;
  /** Re-scan the library folders (e.g. after a download). */
  rescan: () => void;
}

type LibraryContextValue = LibraryContextState & LibraryContextFunctions;

const EMPTY: ReadonlySet<string> = new Set();
const initialState: LibraryContextState = {
  entries: [],
  contentKeys: EMPTY,
  md5s: EMPTY,
  ownedSongIds: EMPTY,
  ownedChartIds: EMPTY,
  scanning: false,
  progress: null,
  error: false,
};

const LibraryContext = createContext<LibraryContextValue>({
  ...initialState,
  isChartInstalled: () => false,
  isSongOwned: () => false,
  rescan: () => undefined,
});

/**
 * Scans the local Clone Hero library (the user's `settings.libraryFolders`) via the host's
 * `platform.libraryScanner`, then flags "installed" two ways: an **inline** contentKey/md5 set match
 * (immediate after the scan, covers ~99%), and the **server** `POST /v1/library/resolve` — which adds
 * the trigram name-matched tail (charts whose content differs from the catalog's copy) and the
 * authoritative owned chart ids. Per-user (like the chart pick): a pure function of the user's local
 * files + the catalog. **Gated on the scanner capability** — web has none, so everything stays empty
 * and every `isX` is false (no badges). Re-scans when the folder list changes (or on `rescan`).
 */
export const LibraryProvider: FC<PropsWithChildren> = ({ children }) => {
  const { libraryScanner } = usePlatform();
  const { settings } = useSettings();
  const client = useApiClient();
  const [state, setState] = useState<LibraryContextState>(initialState);
  const [nonce, setNonce] = useState(0);
  // Guards against running the same scan twice — StrictMode double-invokes effects, and the scan is
  // expensive; holds the in-flight run key so a duplicate mount / re-render skips instead of re-scanning.
  const scanRunRef = useRef<string | null>(null);

  // A stable dependency for the scan effect: .map() returns a NEW array reference each render, so using
  // it directly would make useEffect re-run every render. JSON round-trips paths exactly (an earlier
  // space-joined key shattered "Clone Hero/Songs").
  const folderKey = JSON.stringify(settings.libraryFolders.map((f) => f.path));

  // Live scan progress from the host (main process), while a scan runs.
  useEffect(() => {
    if (!libraryScanner) return;
    return libraryScanner.onScanProgress((progress) =>
      setState((s) => ({ ...s, progress })),
    );
  }, [libraryScanner]);

  useEffect(() => {
    const runKey = `${folderKey}#${nonce}`;
    const folders = JSON.parse(folderKey) as string[];
    if (!libraryScanner || folders.length === 0) {
      scanRunRef.current = null;
      setState(initialState);
      return;
    }
    // `active()` (keyed on the shared run ref) marks the current scan — used so StrictMode's second
    // mount reuses this run's results instead of starting a second scan, and a genuine re-scan discards
    // the stale one. The subscription is per effect-run (cleanup unsubscribes) so it survives StrictMode.
    const active = () => scanRunRef.current === runKey;

    // Resolve + merge each batch of scanned records as it streams in, so the library fills in
    // progressively during a cold scan instead of appearing only at the end.
    const unsub = libraryScanner.onScanBatch((records) => {
      void (async () => {
        if (!active() || records.length === 0) return;
        try {
          const { data } = await client.post<LibraryResolveResponse>(
            "/v1/library/resolve",
            {
              body: {
                charts: records.map((c) => ({
                  contentKey: c.contentKey,
                  name: c.name,
                  artist: c.artist,
                })),
              },
            },
          );
          if (!active()) return;
          setState((s) => {
            const contentKeys = new Set(s.contentKeys);
            const md5s = new Set(s.md5s);
            const ownedSongIds = new Set(s.ownedSongIds);
            const ownedChartIds = new Set(s.ownedChartIds);
            for (const r of records) {
              if (r.contentKey) contentKeys.add(r.contentKey);
              if (r.md5) md5s.add(r.md5);
            }
            for (const id of data.ownedSongIds) ownedSongIds.add(id);
            for (const id of data.ownedChartIds) ownedChartIds.add(id);
            const newEntries: LibraryEntry[] = records.map((c, i) => ({
              ...c,
              songId: data.resolved[i]?.songId ?? null,
              chartId: data.resolved[i]?.chartId ?? null,
              catalogHasLyrics: data.resolved[i]?.hasLyrics ?? null,
              authors: data.resolved[i]?.authors ?? null,
            }));
            return {
              ...s,
              entries: [...s.entries, ...newEntries],
              contentKeys,
              md5s,
              ownedSongIds,
              ownedChartIds,
            };
          });
        } catch {
          if (active()) setState((s) => ({ ...s, error: true }));
        }
      })();
    });

    // The scan itself — guarded so StrictMode's double-mount doesn't run it twice.
    if (scanRunRef.current !== runKey) {
      scanRunRef.current = runKey;
      setState({ ...initialState, scanning: true });
      void (async () => {
        try {
          await libraryScanner.scan(folders); // streams batches via onScanBatch above
          if (active()) setState((s) => ({ ...s, scanning: false, progress: null }));
        } catch {
          if (active())
            setState((s) => ({ ...s, scanning: false, progress: null, error: true }));
        }
      })();
    }

    return () => unsub();
  }, [libraryScanner, folderKey, nonce, client]);

  const isChartInstalled = useCallback(
    (chart: ChartForLibrary): boolean =>
      (chart.md5 != null && state.md5s.has(chart.md5)) ||
      (chart.contentKey != null &&
        chart.contentKey !== "" &&
        state.contentKeys.has(chart.contentKey)) ||
      (chart.id != null && state.ownedChartIds.has(chart.id)),
    [state.md5s, state.contentKeys, state.ownedChartIds],
  );

  const isSongOwned = useCallback(
    (song: SongForLibrary): boolean =>
      (song.id != null && state.ownedSongIds.has(song.id)) ||
      (song.charts ?? []).some((chart) => isChartInstalled(chart)),
    [state.ownedSongIds, isChartInstalled],
  );

  const rescan = useCallback(() => setNonce((n) => n + 1), []);

  const value = useMemo<LibraryContextValue>(
    () => ({ ...state, isChartInstalled, isSongOwned, rescan }),
    [state, isChartInstalled, isSongOwned, rescan],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
};

/** The installed-library matcher — `isChartInstalled` / `isSongOwned` + scan state. */
export const useInstalledLibrary = (): LibraryContextValue => useContext(LibraryContext);
