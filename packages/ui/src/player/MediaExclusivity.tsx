import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type FC,
  type PropsWithChildren,
} from "react";

/** A "stop me" callback — invoked on the currently-active media player when another one claims
 *  exclusivity. Must be a STABLE reference per player (it identifies the holder). */
type Release = () => void;

interface MediaExclusivityValue {
  /** Claim exclusive playback for the player identified by `release`; stops whoever held it before
   *  (unless it's the same player re-claiming). */
  claim: (release: Release) => void;
  /** Drop the claim when a player stops itself — a no-op unless `release` is the current holder. */
  release: (release: Release) => void;
}

// Default is a safe no-op so a player still works when it isn't wrapped in the provider (tests,
// isolated stories) — it just won't coordinate with the others.
const MediaExclusivityContext = createContext<MediaExclusivityValue>({
  claim: () => {},
  release: () => {},
});

/**
 * Coordinates the app's mutually-exclusive media players — the audio MiniPlayer and the chart
 * player: only one plays at a time. Each player `claim`s when it starts; claiming stops whoever was
 * active. Ref-based (the active holder is a mutable ref, not state), so coordinating never triggers a
 * re-render.
 */
export const MediaExclusivityProvider: FC<PropsWithChildren> = ({ children }) => {
  const activeRelease = useRef<Release | null>(null);

  const claim = useCallback((release: Release) => {
    const prev = activeRelease.current;
    // Set the new holder BEFORE stopping the old one, so the old player's own close (which may call
    // `release`) can't clear the new holder or re-enter.
    activeRelease.current = release;
    if (prev && prev !== release) prev();
  }, []);

  const release = useCallback((self: Release) => {
    if (activeRelease.current === self) activeRelease.current = null;
  }, []);

  const value = useMemo(() => ({ claim, release }), [claim, release]);
  return (
    <MediaExclusivityContext.Provider value={value}>
      {children}
    </MediaExclusivityContext.Provider>
  );
};

/** Access the app's media-exclusivity coordinator (see {@link MediaExclusivityProvider}). */
export const useMediaExclusivity = (): MediaExclusivityValue =>
  useContext(MediaExclusivityContext);
