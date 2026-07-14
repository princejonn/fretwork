/** One timed lyric line. `time` is milliseconds from the start of the song. */
export interface LyricLine {
  time: number;
  text: string;
}

export interface ParseLrcOptions {
  /**
   * Extra shift in milliseconds, applied ON TOP of the file's own `[offset:]` tag. Positive moves the
   * lyrics LATER (the sign the user expects from a "sync offset" control). Times never go below 0.
   */
  offsetMs?: number;
}

/** `[mm:ss.xx]` / `[mm:ss.xxx]` / `[mm:ss]` — the `:` fraction separator is a common variant. */
const TIMESTAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?]/g;
/** `[ar:…]`, `[ti:…]`, `[offset:…]`, … — a tag whose key is alphabetic, never a timestamp. */
const METADATA_TAG = /\[[a-zA-Z]+:[^\]]*]/g;
/** Enhanced-LRC per-word timings `<00:12.34>` — stripped from the text, not emitted as lines. */
const WORD_TAG = /<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g;
const OFFSET_TAG = /\[offset:\s*([+-]?\d+)\s*]/i;

/**
 * The LRC spec's `[offset:]` is a PLAYBACK correction: a positive value makes the lyrics appear
 * SOONER, so it is subtracted from every timestamp.
 */
const tagOffset = (lrc: string): number => {
  const match = OFFSET_TAG.exec(lrc);
  if (!match) return 0;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : 0;
};

const timestamps = (line: string): number[] => {
  const times: number[] = [];
  TIMESTAMP.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TIMESTAMP.exec(line)) !== null) {
    const fraction = match[3] ?? "";
    // 2 digits are centiseconds, 3 are milliseconds, 1 is tenths.
    const scale = fraction.length === 3 ? 1 : fraction.length === 2 ? 10 : 100;
    const ms = fraction === "" ? 0 : Number(fraction) * scale;
    times.push((Number(match[1]) * 60 + Number(match[2])) * 1000 + ms);
  }

  return times;
};

/**
 * Parse an LRC file into timed lines, sorted by time. Every timestamp on a line yields its own entry
 * (LRC repeats a chorus by stacking timestamps). Metadata tags (`[ar:]`, `[ti:]`, …) are stripped, not
 * emitted; lines with no timestamp, or no text after the tags, are dropped.
 */
export const parseLrc = (lrc: string, options: ParseLrcOptions = {}): LyricLine[] => {
  const shift = (options.offsetMs ?? 0) - tagOffset(lrc);
  const lines: LyricLine[] = [];

  for (const raw of lrc.split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (trimmed === "") continue;

    const times = timestamps(trimmed);
    if (times.length === 0) continue;

    const text = trimmed
      .replace(TIMESTAMP, "")
      .replace(METADATA_TAG, "")
      .replace(WORD_TAG, "")
      .replace(/\s+/g, " ")
      .trim();
    if (text === "") continue;

    for (const time of times) lines.push({ time: Math.max(0, time + shift), text });
  }

  // Stable by construction (V8's sort is stable), so stacked timestamps keep their file order.
  return lines.sort((a, b) => a.time - b.time);
};
