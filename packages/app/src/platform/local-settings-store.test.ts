import { DEFAULT_SETTINGS } from "@fretwork/platform";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { localSettingsStore } from "./local-settings-store";

// A minimal in-memory localStorage so the store is env-independent (this stub wins over jsdom's too).
const mem = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
});

describe("localSettingsStore", () => {
  beforeEach(() => mem.clear());

  it("returns defaults when nothing is stored", () => {
    expect(localSettingsStore.get()).toEqual(DEFAULT_SETTINGS);
  });

  it("persists and reads settings back (with per-instrument difficulties)", () => {
    localSettingsStore.set({
      ...DEFAULT_SETTINGS,
      instruments: [
        {
          key: "guitar",
          required: true,
          difficulties: [{ key: "hard", required: true }],
        },
      ],
      authorPriority: [{ id: "a1", name: "Harmonix" }],
    });
    const s = localSettingsStore.get();
    expect(s.instruments).toEqual([
      { key: "guitar", required: true, difficulties: [{ key: "hard", required: true }] },
    ]);
    expect(s.authorPriority).toEqual([{ id: "a1", name: "Harmonix" }]);
  });

  it("notifies subscribers on set (and stops after unsubscribe)", () => {
    const listener = vi.fn();
    const unsub = localSettingsStore.subscribe(listener);
    localSettingsStore.set({ ...DEFAULT_SETTINGS });
    expect(listener).toHaveBeenCalledTimes(1);
    unsub();
    localSettingsStore.set({ ...DEFAULT_SETTINGS });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("merges over defaults so a newly-added setting is never undefined", () => {
    mem.set(
      "fretwork.settings",
      JSON.stringify({ authorPriority: [{ id: "x", name: "Y" }] }),
    );
    expect(localSettingsStore.get().instruments).toEqual([]);
  });

  it("coerces a difficulties array onto instruments stored before per-instrument tiers", () => {
    // An instrument persisted before the difficulties field existed.
    mem.set(
      "fretwork.settings",
      JSON.stringify({ instruments: [{ key: "guitar", required: true }] }),
    );
    expect(localSettingsStore.get().instruments).toEqual([
      { key: "guitar", required: true, difficulties: [] },
    ]);
  });

  // Lyrics injection is PARKED (LYRICS_ENABLED=false): the words land seconds early and there's no
  // automatic fix yet. Hiding the toggle is NOT enough — a user who turned it on BEFORE the park has
  // `true` persisted, and would keep silently injecting misaligned lyrics into every download with no UI
  // left to stop it. So the store pins it off.
  it("pins downloadLyrics OFF while the feature is parked, even if it was stored true", () => {
    localStorage.setItem(
      "fretwork.settings",
      JSON.stringify({ downloadLyrics: true, downloadVideos: true }),
    );
    expect(localSettingsStore.get().downloadLyrics).toBe(false);
    // …and it doesn't trample the rest of the blob.
    expect(localSettingsStore.get().downloadVideos).toBe(true);
  });
});
