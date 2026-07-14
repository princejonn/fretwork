import {
  CHART_EVENT_LINE,
  parseChartFile,
  sectionIndex,
  serializeChartFile,
  type ChartSectionBlock,
} from "./chart-file";
import { isLyricEvent } from "./inject-chart";

export type ChartRemoval =
  /** Lyric/phrase events were stripped — `content` is the rewritten chart. */
  | { status: "removed"; content: string }
  /** The chart carries no lyric events (no `[Events]` section, or none of ours in it) — nothing to write. */
  | { status: "no-lyrics" };

/**
 * The inverse of `injectChartLyrics`: strip the `lyric` / `phrase_start` / `phrase_end` events
 * from a `notes.chart`'s `[Events]`, leaving every other event (sections, …) and every other section
 * exactly as it was — kept lines are passed through VERBATIM, never reformatted.
 *
 * A `.chart` gives no way to tell OUR lyrics from a charter's (both are plain `E "lyric …"` events —
 * only the MIDI side carries a fingerprint, see `remove-midi.ts`), so the CALLER must only point this
 * at charts it injected into (i.e. the ones whose `hasLyrics` was false when they were scanned).
 *
 * An `[Events]` section left EMPTY by the strip is dropped — injection creates the section when a chart
 * has none, so dropping it again is what makes the undo land on the original file byte-for-byte (and
 * with it the chart's original md5).
 *
 * Idempotent, and byte-safe when there is nothing to do: with no lyric events it returns `no-lyrics`
 * and the file is never rewritten (so a re-serialization can't churn whitespace).
 */
export const removeChartLyrics = (content: string): ChartRemoval => {
  const file = parseChartFile(content);

  const index = sectionIndex(file, "Events");
  if (index === -1) return { status: "no-lyrics" };
  const section = file.blocks[index] as ChartSectionBlock;

  let removed = 0;
  const kept = section.lines.filter((line) => {
    const match = CHART_EVENT_LINE.exec(line);
    // Not a `<tick> = <event>` line (a comment, say), or an event that isn't ours — keep it verbatim.
    if (!match || !isLyricEvent(match[2])) return true;
    removed++;
    return false;
  });

  if (removed === 0) return { status: "no-lyrics" };

  if (kept.length === 0) file.blocks.splice(index, 1);
  else section.lines = kept;

  return { status: "removed", content: serializeChartFile(file) };
};
