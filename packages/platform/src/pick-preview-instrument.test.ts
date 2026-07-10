import { describe, expect, it } from "vitest";
import { pickPreviewInstrument } from "./pick-preview-instrument";
import { DEFAULT_SETTINGS, type Settings } from "./settings-store";

const settings = (over: Partial<Settings> = {}): Settings => ({
  ...DEFAULT_SETTINGS,
  ...over,
});

const ALL = ["easy", "medium", "hard", "expert"];

describe("pickPreviewInstrument", () => {
  it("returns null when the chart charts nothing playable", () => {
    expect(pickPreviewInstrument([], settings())).toBeNull();
  });

  it("picks the top REQUIRED settings instrument the chart charts", () => {
    const pick = pickPreviewInstrument(
      [
        { instrument: "guitar", difficulties: ALL },
        { instrument: "drums", difficulties: ALL },
      ],
      settings({
        instruments: [
          { key: "bass", required: true, difficulties: [] }, // required but not charted → skipped
          { key: "drums", required: true, difficulties: [] }, // first required that IS charted
          { key: "guitar", required: false, difficulties: [] },
        ],
      }),
    );
    expect(pick).toEqual({ instrument: "drums", difficulty: "expert" });
  });

  it("falls back to a non-required settings instrument (priority order) when no required is charted", () => {
    const pick = pickPreviewInstrument(
      [
        { instrument: "guitar", difficulties: ALL },
        { instrument: "keys", difficulties: ALL },
      ],
      settings({
        instruments: [
          { key: "bass", required: true, difficulties: [] }, // not charted
          { key: "keys", required: false, difficulties: [] }, // charted, higher priority than guitar
          { key: "guitar", required: false, difficulties: [] },
        ],
      }),
    );
    expect(pick).toEqual({ instrument: "keys", difficulty: "expert" });
  });

  it("falls back to whatever the chart offers when settings match nothing", () => {
    const pick = pickPreviewInstrument(
      [{ instrument: "drums", difficulties: ["hard", "medium"] }],
      settings({ instruments: [{ key: "guitar", required: true, difficulties: [] }] }),
    );
    // no settings match → first available; difficulty = hardest charted (hard, not expert)
    expect(pick).toEqual({ instrument: "drums", difficulty: "hard" });
  });

  it("defaults difficulty to the hardest charted tier", () => {
    const pick = pickPreviewInstrument(
      [{ instrument: "guitar", difficulties: ["easy", "medium"] }],
      settings({ instruments: [{ key: "guitar", required: true, difficulties: [] }] }),
    );
    expect(pick).toEqual({ instrument: "guitar", difficulty: "medium" });
  });
});
