import { useEffect, useRef, useState } from "react";
import type { PlayButtonState } from "../components/PlayButton";

export interface AudioPreview {
  state: PlayButtonState;
  /** Playback position 0–100. */
  progress: number;
  toggle: () => void;
}

/** Drives a single 30s preview `<audio>` for the given url: play/pause toggle, buffering ("loading")
 *  and position ("progress"). One clip at a time; the element is torn down when the url changes or
 *  the component unmounts (so navigating away stops playback). No fetch — the url is handed in. */
export const useAudioPreview = (url: string | null): AudioPreview => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mountedRef = useRef(true);
  const [state, setState] = useState<PlayButtonState>("idle");
  const [progress, setProgress] = useState(0);

  // Guard against setState after unmount (async play() resolving late, or events firing after we've
  // navigated away and torn the element down).
  const safeState = (next: PlayButtonState) => mountedRef.current && setState(next);
  const safeProgress = (next: number) => mountedRef.current && setProgress(next);

  useEffect(() => {
    mountedRef.current = true;
    setState("idle");
    setProgress(0);
    return () => {
      mountedRef.current = false;
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [url]);

  const toggle = () => {
    if (!url) return;

    let audio = audioRef.current;
    if (!audio) {
      audio = new Audio(url);
      audioRef.current = audio;
      audio.addEventListener("waiting", () => safeState("loading"));
      audio.addEventListener("playing", () => safeState("playing"));
      audio.addEventListener("ended", () => {
        safeState("idle");
        safeProgress(0);
      });
      audio.addEventListener("timeupdate", () => {
        if (audio && audio.duration > 0) {
          safeProgress((audio.currentTime / audio.duration) * 100);
        }
      });
    }

    if (state === "playing") {
      audio.pause();
      safeState("idle");
      return;
    }

    safeState("loading");
    void audio
      .play()
      .then(() => safeState("playing"))
      .catch(() => safeState("idle"));
  };

  return { state, progress, toggle };
};
