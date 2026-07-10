import { beforeEach, describe, expect, it, vi } from "vitest";
import { browserSettingsStore } from "./browser-settings-store";

// The web vitest env is node (no DOM), so provide a minimal in-memory localStorage.
const mem = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
});

describe("browserSettingsStore", () => {
  beforeEach(() => mem.clear());

  it("returns defaults when nothing is stored", () => {
    expect(browserSettingsStore.get()).toEqual({
      instruments: [],
      authorPriority: [],
      showAllInBrowse: false,
    });
  });

  it("persists and reads settings back (with per-instrument difficulties)", () => {
    browserSettingsStore.set({
      instruments: [
        {
          key: "guitar",
          required: true,
          difficulties: [{ key: "hard", required: true }],
        },
      ],
      authorPriority: [{ id: "a1", name: "Harmonix" }],
      showAllInBrowse: false,
    });
    const s = browserSettingsStore.get();
    expect(s.instruments).toEqual([
      { key: "guitar", required: true, difficulties: [{ key: "hard", required: true }] },
    ]);
    expect(s.authorPriority).toEqual([{ id: "a1", name: "Harmonix" }]);
  });

  it("notifies subscribers on set (and stops after unsubscribe)", () => {
    const listener = vi.fn();
    const unsub = browserSettingsStore.subscribe(listener);
    browserSettingsStore.set({
      instruments: [],
      authorPriority: [],
      showAllInBrowse: false,
    });
    expect(listener).toHaveBeenCalledTimes(1);
    unsub();
    browserSettingsStore.set({
      instruments: [],
      authorPriority: [],
      showAllInBrowse: false,
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("merges over defaults so a newly-added setting is never undefined", () => {
    mem.set(
      "fretwork.settings",
      JSON.stringify({ authorPriority: [{ id: "x", name: "Y" }] }),
    );
    expect(browserSettingsStore.get().instruments).toEqual([]);
  });

  it("coerces a difficulties array onto instruments stored before per-instrument tiers", () => {
    // An instrument persisted before the difficulties field existed.
    mem.set(
      "fretwork.settings",
      JSON.stringify({ instruments: [{ key: "guitar", required: true }] }),
    );
    expect(browserSettingsStore.get().instruments).toEqual([
      { key: "guitar", required: true, difficulties: [] },
    ]);
  });
});
