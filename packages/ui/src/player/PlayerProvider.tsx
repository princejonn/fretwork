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
import type { PlayButtonState } from "../components/PlayButton";
import { useMediaExclusivity } from "./MediaExclusivity";

/** What the player needs to play + display a track (a song's 30s preview). Resolved from a song id
 *  by the injected {@link PlayerProviderProps.loadTrack}. */
export interface PlayerTrack {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl?: string | null;
  /** The preview clip url (a provider `previewUrl`). */
  url: string;
  /** Which provider the preview came from (Deezer/Apple/…) — brands the MiniPlayer. */
  provider?: string;
}

/** Reactive state the player exposes. */
interface PlayerState {
  /** The loaded track, or null when nothing is queued. */
  current: PlayerTrack | null;
  state: PlayButtonState;
  /** Playback position 0–100. */
  progress: number;
}

/** Actions the player exposes. */
interface PlayerFunctions {
  /** Play a song by id (its preview is resolved via `loadTrack`); toggles if already current. A
   *  no-op if the song has no preview. */
  play: (songId: string) => void;
  /** Toggle the current track. */
  toggle: () => void;
  /** Stop + clear the current track (dismiss the MiniPlayer). */
  close: () => void;
}

export type PlayerContextValue = PlayerState & PlayerFunctions;

export interface PlayerProviderProps extends PropsWithChildren {
  /** Resolve a song id to a playable track (title/art/preview/provider), or null when it has no
   *  preview. Injected by the app so `ui` stays free of the api client — the player just needs an id. */
  loadTrack: (songId: string) => Promise<PlayerTrack | null>;
}

const initialState: PlayerState = { current: null, state: "idle", progress: 0 };

const notInitialised = () => {
  throw new Error("PlayerContext has not been initialised");
};

const PlayerContext = createContext<PlayerContextValue>({
  ...initialState,
  play: notInitialised,
  toggle: notInitialised,
  close: notInitialised,
});

/**
 * The one app-wide audio player. A single `<audio>` lives here at the app root (outside the router),
 * so playback + the MiniPlayer survive route changes, and only one preview ever plays. Callers only
 * pass a **song id** — the injected `loadTrack` fetches what the player needs. Follows the app's
 * context pattern: a single {@link PlayerState} object + memoised {@link PlayerFunctions}.
 */
export const PlayerProvider: FC<PlayerProviderProps> = ({ loadTrack, children }) => {
  const [state, setState] = useState<PlayerState>(initialState);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Mirror of the current track so the callbacks stay stable across progress ticks.
  const currentRef = useRef<PlayerTrack | null>(null);
  const { claim, release } = useMediaExclusivity();

  const patch = useCallback(
    (next: Partial<PlayerState>) => setState((prev) => ({ ...prev, ...next })),
    [],
  );

  // Stop + clear this player (dismisses the MiniPlayer). Stable identity — doubles as this player's
  // "release" with the exclusivity coordinator, so starting the chart player closes it.
  const stopSelf = useCallback(() => {
    audioRef.current?.pause();
    currentRef.current = null;
    setState(initialState);
  }, []);

  // Create the element once, wiring the state machine. Browser-only (called from handlers).
  const getAudio = useCallback((): HTMLAudioElement => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.addEventListener("waiting", () => patch({ state: "loading" }));
    audio.addEventListener("playing", () => patch({ state: "playing" }));
    audio.addEventListener("pause", () =>
      setState((prev) => (prev.state === "playing" ? { ...prev, state: "idle" } : prev)),
    );
    audio.addEventListener("ended", () => patch({ state: "idle", progress: 0 }));
    audio.addEventListener("timeupdate", () => {
      if (audio.duration > 0)
        patch({ progress: (audio.currentTime / audio.duration) * 100 });
    });
    audioRef.current = audio;
    return audio;
  }, [patch]);

  const start = useCallback(
    (audio: HTMLAudioElement) => {
      claim(stopSelf); // becoming the active player → stop the chart player if it's up
      patch({ state: "loading" });
      void audio
        .play()
        .then(() => patch({ state: "playing" }))
        .catch(() => patch({ state: "idle" }));
    },
    [claim, stopSelf, patch],
  );

  const play = useCallback(
    (songId: string) => {
      const audio = getAudio();
      if (currentRef.current?.id === songId) {
        // same track → toggle
        if (audio.paused) start(audio);
        else audio.pause();
        return;
      }
      // new track → resolve it by id, then stream its preview
      patch({ state: "loading" });
      void loadTrack(songId).then((track) => {
        if (!track) {
          patch({ state: "idle" });
          return;
        }
        currentRef.current = track;
        patch({ current: track, progress: 0 });
        audio.src = track.url;
        start(audio);
      });
    },
    [getAudio, loadTrack, patch, start],
  );

  const toggle = useCallback(() => {
    if (currentRef.current) play(currentRef.current.id);
  }, [play]);

  const close = useCallback(() => {
    stopSelf();
    release(stopSelf); // give up the exclusivity claim
  }, [stopSelf, release]);

  const value = useMemo<PlayerContextValue>(
    () => ({ ...state, play, toggle, close }),
    [state, play, toggle, close],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
};

/** Access the app-wide player. */
export const usePlayer = (): PlayerContextValue => useContext(PlayerContext);
