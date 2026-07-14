import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLibraryLyrics } from "./use-library-lyrics";

const { mockInject, mockRemove, mockFetch, mockAvailable, mockRescan, state } =
  vi.hoisted(() => ({
    mockInject: vi.fn(),
    mockRemove: vi.fn(),
    mockFetch: vi.fn(),
    mockAvailable: vi.fn(),
    mockRescan: vi.fn(),
    state: {
      entries: [] as Array<{
        path: string;
        contentKey: string | null;
        hasLyrics: boolean;
        songId: string | null;
        catalogHasLyrics: boolean | null;
      }>,
      lyricsInjector: {} as unknown,
      settings: { lyricsOffsetMs: 0, lyricsOffsets: {} as Record<string, number> },
    },
  }));

vi.mock("../platform/platform-context", () => ({
  usePlatform: () => ({ lyricsInjector: state.lyricsInjector }),
}));
vi.mock("../hooks/use-settings", () => ({
  useSettings: () => ({ settings: state.settings }),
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
  mockRemove.mockReset();
  mockFetch.mockReset();
  mockAvailable.mockReset();
  mockRescan.mockReset();
  state.lyricsInjector = { inject: mockInject, remove: mockRemove };
  state.settings = { lyricsOffsetMs: 0, lyricsOffsets: {} };
  state.entries = [
    // no lyrics + matched ⇒ a candidate to ADD to
    {
      path: "/a",
      contentKey: "ka",
      hasLyrics: false,
      songId: "sng_a",
      catalogHasLyrics: false,
    },
    // candidate too, but the proxy holds no lyrics for it
    {
      path: "/d",
      contentKey: "kd",
      hasLyrics: false,
      songId: "sng_d",
      catalogHasLyrics: false,
    },
    // has lyrics AND the catalog says it ships with them ⇒ the CHARTER's. Never ours.
    {
      path: "/b",
      contentKey: "kb",
      hasLyrics: true,
      songId: "sng_b",
      catalogHasLyrics: true,
    },
    // has lyrics but the catalog says it ships WITHOUT ⇒ WE injected these
    {
      path: "/c",
      contentKey: "kc",
      hasLyrics: true,
      songId: "sng_c",
      catalogHasLyrics: false,
    },
    // unmatched — nothing to look up
    {
      path: "/e",
      contentKey: "ke",
      hasLyrics: false,
      songId: null,
      catalogHasLyrics: null,
    },
  ];
  mockAvailable.mockResolvedValue(["sng_a"]);
});

describe("useLibraryLyrics", () => {
  it("counts only charts we can ACTUALLY fix — not every lyric-less chart", async () => {
    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(mockAvailable).toHaveBeenCalledWith(["sng_a", "sng_d"]));
    await waitFor(() => expect(result.current.fixable).toBe(1)); // only sng_a is servable
  });

  // The signal that makes re-apply and remove possible at all: after injection a chart looks like any
  // chart with lyrics, so the CATALOG (which says it ships without) is what identifies our own work.
  it("identifies OUR injections via the catalog, never the charter's", async () => {
    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.injected).toBe(1)); // /c only — never /b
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

  it("NEVER injects into a chart that already has lyrics, and never even looks it up", async () => {
    mockFetch.mockResolvedValue([{ songId: "sng_a", syncedLyrics: LRC }]);
    mockInject.mockResolvedValue([{ path: "/a", injected: true, status: "injected" }]);

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.fixable).toBe(1));
    await act(async () => {
      await result.current.addLyrics();
    });

    expect(mockFetch).toHaveBeenCalledWith(["sng_a"]); // never sng_b (charter's) or sng_d (no lyrics held)
    expect(mockInject).toHaveBeenCalledWith([{ path: "/a", lrc: LRC, offsetMs: 0 }]);
    expect(mockRescan).toHaveBeenCalled();
  });

  // LRC is timed to the commercial recording, so lyrics land seconds early until the offset is tuned.
  it("applies the global offset, and lets a per-chart offset override it", async () => {
    state.settings = { lyricsOffsetMs: 3000, lyricsOffsets: { ka: 4500 } };
    mockFetch.mockResolvedValue([{ songId: "sng_a", syncedLyrics: LRC }]);
    mockInject.mockResolvedValue([{ path: "/a", injected: true, status: "injected" }]);

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.fixable).toBe(1));
    await act(async () => {
      await result.current.addLyrics();
    });

    expect(mockInject).toHaveBeenCalledWith([{ path: "/a", lrc: LRC, offsetMs: 4500 }]);
  });

  // Re-applying is how a bad offset gets corrected — injection is idempotent, so it just rewrites.
  it("re-applies only OUR charts, at the current offset", async () => {
    state.settings = { lyricsOffsetMs: 3200, lyricsOffsets: {} };
    mockFetch.mockResolvedValue([{ songId: "sng_c", syncedLyrics: LRC }]);
    mockInject.mockResolvedValue([{ path: "/c", injected: true, status: "injected" }]);

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.injected).toBe(1));
    await act(async () => {
      await result.current.reapplyLyrics();
    });

    expect(mockFetch).toHaveBeenCalledWith(["sng_c"]);
    expect(mockInject).toHaveBeenCalledWith([{ path: "/c", lrc: LRC, offsetMs: 3200 }]);
  });

  it("removes only OUR charts — never the charter's", async () => {
    mockRemove.mockResolvedValue([{ path: "/c", removed: true, status: "removed" }]);

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.injected).toBe(1));
    let outcome!: Awaited<ReturnType<typeof result.current.removeLyrics>>;
    await act(async () => {
      outcome = await result.current.removeLyrics();
    });

    expect(mockRemove).toHaveBeenCalledWith(["/c"]); // never "/b"
    expect(outcome).toEqual({ changed: 1, attempted: 1, failed: false });
    expect(mockRescan).toHaveBeenCalled();
  });

  it("reports what actually landed, not what was attempted", async () => {
    mockAvailable.mockResolvedValue(["sng_a", "sng_d"]);
    mockFetch.mockResolvedValue([
      { songId: "sng_a", syncedLyrics: LRC },
      { songId: "sng_d", syncedLyrics: LRC },
    ]);
    mockInject.mockResolvedValue([
      { path: "/a", injected: true, status: "injected" },
      { path: "/d", injected: false, status: "failed" },
    ]);

    const { result } = renderHook(() => useLibraryLyrics());
    await waitFor(() => expect(result.current.fixable).toBe(2));
    let outcome!: Awaited<ReturnType<typeof result.current.addLyrics>>;
    await act(async () => {
      outcome = await result.current.addLyrics();
    });

    expect(outcome).toEqual({ changed: 1, attempted: 2, failed: false });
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
