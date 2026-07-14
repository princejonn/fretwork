import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLibraryLyrics } from "./use-library-lyrics";

const { mockInject, mockFetch, mockAvailable, mockRescan, state } = vi.hoisted(() => ({
  mockInject: vi.fn(),
  mockFetch: vi.fn(),
  mockAvailable: vi.fn(),
  mockRescan: vi.fn(),
  state: {
    entries: [] as Array<{ path: string; hasLyrics: boolean; songId: string | null }>,
    lyricsInjector: {} as unknown,
  },
}));

vi.mock("../platform/platform-context", () => ({
  usePlatform: () => ({ lyricsInjector: state.lyricsInjector }),
}));
vi.mock("./LibraryProvider", () => ({
  useInstalledLibrary: () => ({ entries: state.entries, rescan: mockRescan }),
}));
vi.mock("@fretwork/api-client", () => ({
  useFetchLibraryLyrics: () => mockFetch,
  useFetchAvailableLibraryLyrics: () => mockAvailable,
}));

const LRC = "[00:10.00] words";

beforeEach(() => {
  mockInject.mockReset();
  mockFetch.mockReset();
  mockAvailable.mockReset();
  mockRescan.mockReset();
  state.lyricsInjector = { inject: mockInject };
  state.entries = [
    // candidate: matched + no lyrics of its own
    { path: "/lib/a", hasLyrics: false, songId: "sng_a" },
    // candidate too, but the proxy has no lyrics for it
    { path: "/lib/d", hasLyrics: false, songId: "sng_d" },
    // ALREADY has the charter's lyrics — must never be touched
    { path: "/lib/b", hasLyrics: true, songId: "sng_b" },
    // unmatched — no song to look lyrics up by
    { path: "/lib/c", hasLyrics: false, songId: null },
  ];
  mockAvailable.mockResolvedValue(["sng_a"]);
});

describe("useLibraryLyrics", () => {
  // The bug this fixes: the count used to be "charts that COULD have lyrics", which offered an action we
  // often couldn't deliver — a library with 168 lyric-less charts and 0 usable lyrics still showed
  // "Add lyrics (168)", then reported "no lyrics available" on click.
  it("counts only charts we can ACTUALLY fix — not every lyric-less chart", async () => {
    const { result } = renderHook(() => useLibraryLyrics());
    // Only the matched, lyric-less charts are even asked about.
    await waitFor(() => expect(mockAvailable).toHaveBeenCalledWith(["sng_a", "sng_d"]));
    // …and only the one the proxy confirmed it can serve is counted.
    await waitFor(() => expect(result.current.fixable).toBe(1));
  });

  it("offers nothing when the proxy has lyrics for NONE of them", async () => {
    mockAvailable.mockResolvedValue([]);
    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(mockAvailable).toHaveBeenCalled());
    expect(result.current.fixable).toBe(0);
  });

  it("offers nothing when the availability probe FAILS (never a button that dies on click)", async () => {
    mockAvailable.mockRejectedValue(new Error("proxy down"));
    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(mockAvailable).toHaveBeenCalled());
    expect(result.current.fixable).toBe(0);
  });

  // Injection REPLACES the notes file's lyric events, so a chart with the charter's own lyrics would be
  // destroyed. (1588 of the PO's 1756 charts are in that state.)
  it("NEVER injects into a chart that already has lyrics, and never even looks it up", async () => {
    mockFetch.mockResolvedValue([{ songId: "sng_a", syncedLyrics: LRC }]);
    mockInject.mockResolvedValue([
      { path: "/lib/a", injected: true, status: "injected" },
    ]);

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.fixable).toBe(1));
    await act(async () => {
      await result.current.addLyrics();
    });

    expect(mockFetch).toHaveBeenCalledWith(["sng_a"]); // never sng_b (has lyrics) or sng_d (no lyrics held)
    expect(mockInject).toHaveBeenCalledWith([{ path: "/lib/a", lrc: LRC }]);
    expect(mockRescan).toHaveBeenCalled();
  });

  it("reports what actually landed, not what was attempted", async () => {
    mockAvailable.mockResolvedValue(["sng_a", "sng_d"]);
    mockFetch.mockResolvedValue([
      { songId: "sng_a", syncedLyrics: LRC },
      { songId: "sng_d", syncedLyrics: LRC },
    ]);
    mockInject.mockResolvedValue([
      { path: "/lib/a", injected: true, status: "injected" },
      { path: "/lib/d", injected: false, status: "failed" },
    ]);

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.fixable).toBe(2));
    let outcome!: Awaited<ReturnType<typeof result.current.addLyrics>>;
    await act(async () => {
      outcome = await result.current.addLyrics();
    });

    expect(outcome).toEqual({ injected: 1, attempted: 2, failed: false });
  });

  it("surfaces a lookup failure instead of silently claiming success", async () => {
    mockFetch.mockRejectedValue(new Error("proxy down"));

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.fixable).toBe(1));
    let outcome!: Awaited<ReturnType<typeof result.current.addLyrics>>;
    await act(async () => {
      outcome = await result.current.addLyrics();
    });

    expect(outcome.failed).toBe(true);
    expect(mockInject).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.busy).toBe(false));
  });

  it("is unavailable without the host capability (web) and never probes", async () => {
    state.lyricsInjector = undefined;
    const { result } = renderHook(() => useLibraryLyrics());
    expect(result.current.available).toBe(false);
    expect(result.current.fixable).toBe(0);
    expect(mockAvailable).not.toHaveBeenCalled();
  });
});
