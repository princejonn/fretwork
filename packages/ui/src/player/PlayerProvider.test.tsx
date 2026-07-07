import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerProvider, usePlayer, type PlayerTrack } from "./PlayerProvider";

// jsdom has no real media element; stub the Audio the provider constructs.
const created: FakeAudio[] = [];
class FakeAudio {
  src = "";
  paused = true;
  currentTime = 0;
  duration = 30;
  play = vi.fn().mockImplementation(() => {
    this.paused = false;
    return Promise.resolve();
  });
  pause = vi.fn().mockImplementation(() => {
    this.paused = true;
  });
  addEventListener = vi.fn();
  constructor() {
    created.push(this);
  }
}

// The app injects loadTrack (id → track). Here it returns a track per id, except "silent" which has
// no preview (null) — the null-track path must be a no-op.
const url = (id: string) =>
  id === "s2" ? "https://cdn/two.mp3" : "https://cdn/clip.mp3";
const loadTrack = vi.fn(async (id: string): Promise<PlayerTrack | null> =>
  id === "silent" ? null : { id, title: `Song ${id}`, url: url(id) },
);

const Harness = () => {
  const { current, state, play, close } = usePlayer();
  return (
    <>
      <span data-testid="current">{current?.id ?? "none"}</span>
      <span data-testid="state">{state}</span>
      <button onClick={() => play("s1")}>play-s1</button>
      <button onClick={() => play("s2")}>play-s2</button>
      <button onClick={() => play("silent")}>play-silent</button>
      <button onClick={close}>close</button>
    </>
  );
};

const renderPlayer = () =>
  render(
    <PlayerProvider loadTrack={loadTrack}>
      <Harness />
    </PlayerProvider>,
  );

const currentIs = (id: string) =>
  waitFor(() => expect(screen.getByTestId("current")).toHaveTextContent(id));

describe("PlayerProvider", () => {
  beforeEach(() => {
    created.length = 0;
    loadTrack.mockClear();
    vi.stubGlobal("Audio", FakeAudio);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("resolves a song id via loadTrack, sets it current, and streams its url", async () => {
    renderPlayer();
    fireEvent.click(screen.getByText("play-s1"));
    await currentIs("s1");
    expect(loadTrack).toHaveBeenCalledWith("s1");
    expect(created).toHaveLength(1);
    expect(created[0].src).toBe("https://cdn/clip.mp3");
    expect(created[0].play).toHaveBeenCalled();
  });

  it("reuses the one audio element when switching tracks", async () => {
    renderPlayer();
    fireEvent.click(screen.getByText("play-s1"));
    await currentIs("s1");
    fireEvent.click(screen.getByText("play-s2"));
    await currentIs("s2");
    expect(created).toHaveLength(1); // same element, new src
    expect(created[0].src).toBe("https://cdn/two.mp3");
  });

  it("toggling the current track pauses it (no re-resolve)", async () => {
    renderPlayer();
    fireEvent.click(screen.getByText("play-s1"));
    await currentIs("s1");
    expect(loadTrack).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("play-s1")); // same id → toggle, not reload
    expect(created[0].pause).toHaveBeenCalled();
    expect(loadTrack).toHaveBeenCalledTimes(1);
  });

  it("does nothing when the song has no preview", async () => {
    renderPlayer();
    fireEvent.click(screen.getByText("play-silent"));
    await waitFor(() => expect(loadTrack).toHaveBeenCalledWith("silent"));
    expect(screen.getByTestId("current")).toHaveTextContent("none");
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent("idle"));
  });

  it("close stops playback and clears the current track", async () => {
    renderPlayer();
    fireEvent.click(screen.getByText("play-s1"));
    await currentIs("s1");
    fireEvent.click(screen.getByText("close"));
    expect(screen.getByTestId("current")).toHaveTextContent("none");
    expect(created[0].pause).toHaveBeenCalled();
  });
});
