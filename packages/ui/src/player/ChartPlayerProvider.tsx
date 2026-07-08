import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type FC,
  type PropsWithChildren,
} from "react";
import { useMediaExclusivity } from "./MediaExclusivity";

/** What the chart player needs to render a chart. Resolved from a chart id by the injected
 *  {@link ChartPlayerProviderProps.loadChart} — which also picks the instrument + difficulty from the
 *  user's settings priority. */
export interface ChartPlayerTrack {
  chartId: string;
  /** The `.sng` URL to render (the proxy's `sngUrl`). */
  sngUrl: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  /** Which instrument's highway to render (settings-picked, renderer-supported). */
  instrument: string;
  difficulty: string;
}

/** Large centred modal (~70% screen) vs the small bottom-right corner player. */
export type ChartPlayerMode = "modal" | "mini";

/** Optionally render a SPECIFIC instrument (+ difficulty) instead of the settings default — e.g. the
 *  per-instrument "view" button in the intensity popover. Difficulty defaults to the hardest charted
 *  tier when omitted. */
export interface ChartPreviewTarget {
  instrument: string;
  difficulty?: string;
}

interface ChartPlayerState {
  current: ChartPlayerTrack | null;
  mode: ChartPlayerMode;
  /** True while resolving the chart id — before the player itself mounts. */
  loading: boolean;
}

interface ChartPlayerFunctions {
  /** Open a chart by id — resolved via `loadChart` and shown in the large modal. Stops the audio
   *  MiniPlayer. Pass `target` to render a specific instrument (the popover's per-instrument "view");
   *  omit it for the settings-picked default. Re-opening the same chart + instrument just re-expands. */
  open: (chartId: string, target?: ChartPreviewTarget) => void;
  /** Stop + dismiss the chart player. */
  close: () => void;
  setMode: (mode: ChartPlayerMode) => void;
  /** Toggle modal ⟷ mini (pop up / pop down) — playback continues. */
  toggleMode: () => void;
}

export type ChartPlayerContextValue = ChartPlayerState & ChartPlayerFunctions;

export interface ChartPlayerProviderProps extends PropsWithChildren {
  /** Resolve a chart id to a renderable track (`.sng` + title/art + instrument). Picks the instrument
   *  from `target` when given (must be a playable one), else from the user's settings priority. null
   *  when the chart can't be previewed. Injected by the app so `ui` stays free of the api client +
   *  settings store. */
  loadChart: (
    chartId: string,
    target?: ChartPreviewTarget,
  ) => Promise<ChartPlayerTrack | null>;
}

const initialState: ChartPlayerState = { current: null, mode: "modal", loading: false };

const notInitialised = () => {
  throw new Error("ChartPlayerContext has not been initialised");
};

const ChartPlayerContext = createContext<ChartPlayerContextValue>({
  ...initialState,
  open: notInitialised,
  close: notInitialised,
  setMode: notInitialised,
  toggleMode: notInitialised,
});

/**
 * The one app-wide chart-preview player. Mirrors {@link PlayerProvider} (the audio player): a single
 * {@link ChartPlayerState} + memoised functions, callers pass only a **chart id**, and the injected
 * `loadChart` fetches what the renderer needs. Registered with the media-exclusivity coordinator so
 * opening a chart stops the audio player (and vice versa).
 */
export const ChartPlayerProvider: FC<ChartPlayerProviderProps> = ({
  loadChart,
  children,
}) => {
  const [state, setState] = useState<ChartPlayerState>(initialState);
  const { claim, release } = useMediaExclusivity();
  // Mirrors of the current chart + instrument so `open` can skip a reload without depending on state.
  const currentIdRef = useRef<string | null>(null);
  const currentInstrumentRef = useRef<string | null>(null);

  const stopSelf = useCallback(() => {
    currentIdRef.current = null;
    currentInstrumentRef.current = null;
    setState(initialState);
  }, []);

  const close = useCallback(() => {
    stopSelf();
    release(stopSelf);
  }, [stopSelf, release]);

  const open = useCallback(
    (chartId: string, target?: ChartPreviewTarget) => {
      claim(stopSelf); // becoming the active player → stop the audio MiniPlayer
      const sameChart = currentIdRef.current === chartId;
      const sameInstrument =
        !target || currentInstrumentRef.current === target.instrument;
      if (sameChart && sameInstrument) {
        setState((prev) => ({ ...prev, mode: "modal" })); // already loaded → re-expand
        return;
      }
      setState({ current: null, mode: "modal", loading: true });
      void loadChart(chartId, target).then((track) => {
        if (!track) {
          close();
          return;
        }
        currentIdRef.current = track.chartId;
        currentInstrumentRef.current = track.instrument;
        setState({ current: track, mode: "modal", loading: false });
      });
    },
    [claim, loadChart, stopSelf, close],
  );

  const setMode = useCallback(
    (mode: ChartPlayerMode) => setState((prev) => ({ ...prev, mode })),
    [],
  );
  const toggleMode = useCallback(
    () =>
      setState((prev) => ({ ...prev, mode: prev.mode === "modal" ? "mini" : "modal" })),
    [],
  );

  const value = useMemo<ChartPlayerContextValue>(
    () => ({ ...state, open, close, setMode, toggleMode }),
    [state, open, close, setMode, toggleMode],
  );

  return (
    <ChartPlayerContext.Provider value={value}>{children}</ChartPlayerContext.Provider>
  );
};

/** Access the app-wide chart player. */
export const useChartPlayer = (): ChartPlayerContextValue =>
  useContext(ChartPlayerContext);
