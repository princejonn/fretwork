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
    expect(localSettingsStore.get()).toEqual({
      instruments: [],
      authorPriority: [],
      showAllInBrowse: false,
    });
  });

  it("persists and reads settings back (with per-instrument difficulties)", () => {
    localSettingsStore.set({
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
    const s = localSettingsStore.get();
    expect(s.instruments).toEqual([
      { key: "guitar", required: true, difficulties: [{ key: "hard", required: true }] },
    ]);
    expect(s.authorPriority).toEqual([{ id: "a1", name: "Harmonix" }]);
  });

  it("notifies subscribers on set (and stops after unsubscribe)", () => {
    const listener = vi.fn();
    const unsub = localSettingsStore.subscribe(listener);
    localSettingsStore.set({
      instruments: [],
      authorPriority: [],
      showAllInBrowse: false,
    });
    expect(listener).toHaveBeenCalledTimes(1);
    unsub();
    localSettingsStore.set({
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
});
