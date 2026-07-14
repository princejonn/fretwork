import {
  CHART_EVENT_LINE,
  findSection,
  parseChartFile,
  sectionIndex,
  serializeChartFile,
  type ChartFile,
  type ChartSectionBlock,
} from "./chart-file";
import { groupPhrases, type GroupPhrasesOptions } from "./group-phrases";
import { chartTempoMap } from "./tempo-map";
import type { LyricLine } from "./parse-lrc";

/** Events we own: injecting REPLACES these, everything else in `[Events]` is kept. */
const LYRIC_EVENT = /^E\s+"?(?:lyric\b|phrase_start\b|phrase_end\b)/i;

/** True for an `[Events]` body we own — the event's part after `<tick> = `, e.g. `E "lyric la"`. The one
 *  definition of "a lyric event", shared by injection (replaces them) and removal (strips them). */
export const isLyricEvent = (body: string): boolean => LYRIC_EVENT.test(body);

interface ChartEvent {
  tick: number;
  /** The part after `<tick> = `, e.g. `E "lyric la"`. */
  body: string;
}

/** `.chart` global events are a single quoted line — no escape exists for `"`, so swap it for `'`. */
const sanitize = (text: string): string =>
  text
    .replace(/["\r\n]+/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const formatEvent = (event: ChartEvent): string => `  ${event.tick} = ${event.body}`;

const lyricEvents = (
  lines: LyricLine[],
  file: ChartFile,
  options: GroupPhrasesOptions,
) => {
  const tempo = chartTempoMap(file);
  const events: ChartEvent[] = [];

  for (const phrase of groupPhrases(lines, options)) {
    const start = tempo.msToTick(phrase.startMs);
    events.push({ tick: start, body: `E "phrase_start"` });

    for (const line of phrase.lines) {
      const text = sanitize(line.text);
      if (text === "") continue;
      events.push({ tick: tempo.msToTick(line.time), body: `E "lyric ${text}"` });
    }

    events.push({
      tick: Math.max(tempo.msToTick(phrase.endMs), start + 1),
      body: `E "phrase_end"`,
    });
  }

  return events;
};

/** Where a new `[Events]` section goes: after `[SyncTrack]`, else after `[Song]`, else at the end. */
const insertAt = (file: ChartFile): number => {
  const sync = sectionIndex(file, "SyncTrack");
  if (sync !== -1) return sync + 1;
  const song = sectionIndex(file, "Song");
  if (song !== -1) return song + 1;
  return file.blocks.length;
};

/**
 * Inject lyrics into a `notes.chart` as `[Events]` `phrase_start` / `lyric` / `phrase_end` events,
 * using the file's REAL tempo map (every `[SyncTrack]` `B` event), so lyrics stay in sync across tempo
 * changes.
 *
 * Idempotent: existing lyric/phrase events are dropped and rebuilt, so injecting twice yields the same
 * file. Every other event (sections, etc.) and every other section is preserved; `[Events]` is created
 * when the chart has none.
 */
export const injectChartLyrics = (
  content: string,
  lines: LyricLine[],
  options: GroupPhrasesOptions = {},
): string => {
  const file = parseChartFile(content);
  const generated = lyricEvents(lines, file, options);

  const kept: string[] = [];
  const existing: ChartEvent[] = [];

  const section = findSection(file, "Events");
  for (const line of section?.lines ?? []) {
    if (line.trim() === "") continue;
    const match = CHART_EVENT_LINE.exec(line);
    if (!match) {
      // Not a `<tick> = <event>` line (a comment, say) — keep it verbatim, above the events.
      kept.push(line);
      continue;
    }
    const body = match[2];
    if (isLyricEvent(body)) continue;
    existing.push({ tick: Number(match[1]), body });
  }

  // Stable sort: at the same tick, chart-native events come before ours, and ours keep the order they
  // were generated in (phrase_start → lyric → phrase_end).
  const merged = [...existing, ...generated].sort((a, b) => a.tick - b.tick);
  const body = [...kept, ...merged.map(formatEvent)];

  if (section) {
    section.lines = body;
  } else {
    const block: ChartSectionBlock = { kind: "section", name: "Events", lines: body };
    file.blocks.splice(insertAt(file), 0, block);
  }

  return serializeChartFile(file);
};
