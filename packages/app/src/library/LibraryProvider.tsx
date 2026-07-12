import { useApiClient } from "@fretwork/api-client";
import type { LibraryResolveResponse } from "@fretwork/contract";
import type { ChartLike, ScannedLibraryChart } from "@fretwork/platform";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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

  // Join the paths into a stable dependency (a new array each render otherwise re-scans forever).
  const folderKey = settings.libraryFolders.map((f) => f.path).join(" ");

  useEffect(() => {
    const folders = folderKey ? folderKey.split(" ") : [];
    if (!libraryScanner || folders.length === 0) {
      setState(initialState);
      return;
    }
    let cancelled = false;
    setState((s) => ({ ...s, scanning: true }));
    void (async () => {
      try {
        const charts = await libraryScanner.scan(folders);
        if (cancelled) return;
        // Inline sets + base entries are ready immediately — badges + the Library table (unmatched)
        // render before the resolve round-trip fills in the catalog matches.
        const contentKeys = new Set(
          charts.map((c) => c.contentKey).filter((k): k is string => Boolean(k)),
        );
        const md5s = new Set(charts.map((c) => c.md5));
        const baseEntries: LibraryEntry[] = charts.map((c) => ({
          ...c,
          songId: null,
          chartId: null,
        }));
        setState({
          ...initialState,
          entries: baseEntries,
          contentKeys,
          md5s,
          scanning: true,
        });
        // Resolve the fuzzy tail + authoritative ids + per-chart matches server-side.
        const { data } = await client.post<LibraryResolveResponse>(
          "/v1/library/resolve",
          {
            body: {
              charts: charts.map((c) => ({
                contentKey: c.contentKey,
                name: c.name,
                artist: c.artist,
              })),
            },
          },
        );
        if (cancelled) return;
        setState({
          entries: charts.map((c, i) => ({
            ...c,
            songId: data.resolved[i]?.songId ?? null,
            chartId: data.resolved[i]?.chartId ?? null,
          })),
          contentKeys,
          md5s,
          ownedSongIds: new Set(data.ownedSongIds),
          ownedChartIds: new Set(data.ownedChartIds),
          scanning: false,
        });
      } catch {
        // A failed scan/resolve leaves whatever inline sets we already set; just stop the spinner.
        if (!cancelled) setState((s) => ({ ...s, scanning: false }));
      }
    })();
    return () => {
      cancelled = true;
    };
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
