import { findSection, type ChartFile } from "./chart-file";
import {
  isMetaEvent,
  metaPayload,
  META_TEMPO,
  readTrackEvents,
  type MidiFile,
} from "./midi-file";

/** 120 bpm — the SMF default when a file carries no tempo event, and Clone Hero's chart default. */
export const DEFAULT_US_PER_QUARTER = 500_000;
/** Moonscraper's default `Resolution` when a `.chart` omits it. */
export const DEFAULT_RESOLUTION = 192;

export interface TempoEvent {
  tick: number;
  /** Microseconds per quarter note — the MIDI unit. `bpm = 60_000_000 / usPerQuarter`. */
  usPerQuarter: number;
}

export interface TempoMap {
  /** Ticks per quarter note (`.chart` Resolution / MIDI division). */
  resolution: number;
  /** Normalized tempo events: sorted, deduped, always starting at tick 0. */
  events: TempoEvent[];
  /** Milliseconds from the start of the song → tick. */
  msToTick(ms: number): number;
  /** Tick → milliseconds from the start of the song. */
  tickToMs(tick: number): number;
}

/**
 * Build a real tempo map: a piecewise-linear tick↔time curve, one segment per tempo event.
 *
 * The naive conversion (`ticksPerMs = resolution * firstBpm / 60000`) is only correct for a chart with
 * ONE tempo. Every later tempo change bends the curve, so a single-bpm conversion puts every lyric
 * after the first change at the wrong tick — and the error accumulates, so the lyrics drift further out
 * of sync the longer the song runs. Here each segment converts at its OWN tempo and we carry the
 * accumulated time across segment boundaries, which is exact at any point in the song.
 */
export const createTempoMap = (resolution: number, events: TempoEvent[]): TempoMap => {
  if (!Number.isFinite(resolution) || resolution <= 0) {
    throw new RangeError(`tempo map needs a positive resolution, got ${resolution}`);
  }

  // Sort by tick (stable, so a later event at the same tick wins — file order decides), drop nonsense.
  const sorted = events
    .filter(
      (event) =>
        Number.isFinite(event.tick) &&
        event.tick >= 0 &&
        Number.isFinite(event.usPerQuarter) &&
        event.usPerQuarter > 0,
    )
    .map((event) => ({ tick: Math.round(event.tick), usPerQuarter: event.usPerQuarter }))
    .sort((a, b) => a.tick - b.tick);

  const normalized: TempoEvent[] = [];
  for (const event of sorted) {
    const last = normalized[normalized.length - 1];
    if (last && last.tick === event.tick) normalized[normalized.length - 1] = event;
    else normalized.push(event);
  }
  if (normalized.length === 0 || normalized[0].tick > 0) {
    normalized.unshift({ tick: 0, usPerQuarter: DEFAULT_US_PER_QUARTER });
  }

  // Milliseconds per tick within each segment, and the accumulated time at each segment's start.
  const msPerTick = normalized.map((event) => event.usPerQuarter / 1000 / resolution);
  const startMs: number[] = [0];
  for (let i = 1; i < normalized.length; i++) {
    const ticks = normalized[i].tick - normalized[i - 1].tick;
    startMs[i] = startMs[i - 1] + ticks * msPerTick[i - 1];
  }

  // Last index whose value is <= target (binary search; charts can carry hundreds of tempo events).
  const segmentAt = (values: number[], target: number): number => {
    let lo = 0;
    let hi = values.length - 1;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (values[mid] <= target) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };

  const ticks = normalized.map((event) => event.tick);

  return {
    resolution,
    events: normalized,

    msToTick(ms: number): number {
      if (!Number.isFinite(ms) || ms <= 0) return 0;
      const i = segmentAt(startMs, ms);
      return Math.max(0, Math.round(ticks[i] + (ms - startMs[i]) / msPerTick[i]));
    },

    tickToMs(tick: number): number {
      if (!Number.isFinite(tick) || tick <= 0) return 0;
      const i = segmentAt(ticks, tick);
      return startMs[i] + (tick - ticks[i]) * msPerTick[i];
    },
  };
};

const RESOLUTION_LINE = /^\s*Resolution\s*=\s*(\d+)\s*$/i;
/** `<tick> = B <bpm * 1000>` — a `.chart` [SyncTrack] tempo event. */
const CHART_TEMPO_LINE = /^\s*(\d+)\s*=\s*B\s+(\d+)\s*$/i;

/**
 * The tempo map of a `.chart`: `Resolution` from `[Song]`, every `B` event from `[SyncTrack]`. Falls
 * back to 192 / 120 bpm when the file omits them (same defaults as Moonscraper).
 */
export const chartTempoMap = (file: ChartFile): TempoMap => {
  const song = findSection(file, "Song");
  const sync = findSection(file, "SyncTrack");

  let resolution = DEFAULT_RESOLUTION;
  for (const line of song?.lines ?? []) {
    const match = RESOLUTION_LINE.exec(line);
    const parsed = match ? Number(match[1]) : 0;
    if (parsed > 0) resolution = parsed;
  }

  const events: TempoEvent[] = [];
  for (const line of sync?.lines ?? []) {
    const match = CHART_TEMPO_LINE.exec(line);
    if (!match) continue;
    const milliBpm = Number(match[2]);
    if (milliBpm <= 0) continue;
    // B 120000 = 120.000 bpm → 60_000_000 µs per minute / bpm, i.e. 60e9 / milliBpm.
    events.push({ tick: Number(match[1]), usPerQuarter: 60_000_000_000 / milliBpm });
  }

  return createTempoMap(resolution, events);
};

/**
 * The tempo map of a `.mid`: `division` from the header, every `FF 51 03` tempo meta event. Scans ALL
 * tracks — format 1 keeps them on track 0 and format 0 has only one track, but a merged tempo view is
 * correct either way.
 */
export const midiTempoMap = (file: MidiFile): TempoMap => {
  const events: TempoEvent[] = [];

  for (const chunk of file.chunks) {
    if (chunk.type !== "MTrk") continue;
    for (const event of readTrackEvents(chunk.data)) {
      if (!isMetaEvent(event.bytes, META_TEMPO)) continue;
      const payload = metaPayload(event.bytes);
      if (payload.length !== 3) continue;
      events.push({
        tick: event.tick,
        usPerQuarter: (payload[0] << 16) | (payload[1] << 8) | payload[2],
      });
    }
  }

  return createTempoMap(file.division, events);
};
