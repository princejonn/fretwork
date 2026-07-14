import type { LyricLine } from "./parse-lrc";

/** A run of lines sung together — one `phrase_start`/`phrase_end` pair (chart) or one phrase note
 *  (MIDI). Clone Hero needs the phrase markers, not just the lyrics, to display anything. */
export interface LyricPhrase {
  lines: LyricLine[];
  startMs: number;
  endMs: number;
}

export interface GroupPhrasesOptions {
  /** A silence longer than this between two lines starts a new phrase. */
  gapMs?: number;
  /** A line never holds the phrase open longer than this (the last line has no successor to end it). */
  maxLineMs?: number;
  /** A phrase is always at least this long, so its end never lands on its start. */
  minPhraseMs?: number;
}

const DEFAULT_GAP_MS = 3_000;
const DEFAULT_MAX_LINE_MS = 3_000;
const DEFAULT_MIN_PHRASE_MS = 250;

/**
 * Group sorted lyric lines into phrases. A line runs until the next line starts (capped at
 * `maxLineMs`); a gap longer than `gapMs` ends the phrase and starts the next one.
 */
export const groupPhrases = (
  lines: LyricLine[],
  options: GroupPhrasesOptions = {},
): LyricPhrase[] => {
  const gapMs = options.gapMs ?? DEFAULT_GAP_MS;
  const maxLineMs = options.maxLineMs ?? DEFAULT_MAX_LINE_MS;
  const minPhraseMs = options.minPhraseMs ?? DEFAULT_MIN_PHRASE_MS;

  const sorted = [...lines].sort((a, b) => a.time - b.time);
  if (sorted.length === 0) return [];

  // How long each line holds, before phrasing: until the next line, capped — the last line has no
  // successor, so it gets the cap.
  const duration = (index: number): number => {
    const next = sorted[index + 1];
    if (!next) return maxLineMs;
    return Math.min(Math.max(next.time - sorted[index].time, 0), maxLineMs);
  };

  const phrases: LyricPhrase[] = [];
  let current: LyricLine[] = [sorted[0]];

  const close = (endIndex: number): void => {
    const start = current[0].time;
    const end = sorted[endIndex].time + Math.max(duration(endIndex), minPhraseMs);
    phrases.push({
      lines: current,
      startMs: start,
      endMs: Math.max(end, start + minPhraseMs),
    });
  };

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].time - sorted[i - 1].time > gapMs) {
      close(i - 1);
      current = [];
    }
    current.push(sorted[i]);
  }
  close(sorted.length - 1);

  return phrases;
};

/** The end of a line WITHIN its phrase: the next line's start, or the phrase's end for the last one. */
export const lineEndMs = (phrase: LyricPhrase, index: number): number =>
  phrase.lines[index + 1]?.time ?? phrase.endMs;
