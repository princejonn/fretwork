import { groupPhrases, lineEndMs, type GroupPhrasesOptions } from "./group-phrases";
import {
  buildTrackChunk,
  metaEvent,
  META_LYRIC,
  META_TRACK_NAME,
  parseMidiFile,
  readTrackEvents,
  readTrackName,
  serializeMidiFile,
  type MidiEvent,
  type MidiFile,
} from "./midi-file";
import type { LyricLine } from "./parse-lrc";
import { midiTempoMap, type TempoMap } from "./tempo-map";

export const VOCALS_TRACK_NAME = "PART VOCALS";
/** Middle C — inside the 36-84 vocal range Clone Hero accepts. */
export const VOCAL_NOTE = 60;
/** A6 — the phrase marker. Without it Clone Hero displays nothing, however many lyrics are present. */
export const PHRASE_NOTE = 105;

const CHANNEL = 0;
const VELOCITY = 100;
/** A word's note stops slightly before the next one starts, so same-pitch notes never overlap. */
const WORD_NOTE_RATIO = 0.9;

/** At one tick: note-offs, then text, then note-ons — so a note-off never cancels the note that starts
 *  there (a phrase ending exactly where the next begins). */
const OFF = 0;
const TEXT = 1;
const ON = 2;

interface TimedEvent extends MidiEvent {
  priority: number;
  /** Generation order — the tiebreak that keeps the sort deterministic. */
  order: number;
}

const noteOn = (note: number): Buffer => Buffer.from([0x90 | CHANNEL, note, VELOCITY]);
const noteOff = (note: number): Buffer => Buffer.from([0x80 | CHANNEL, note, 0]);

/** A note-off is never before its note-on, never past the next note of the same pitch, and one tick
 *  long at minimum when there is room. */
const offTick = (start: number, desired: number, next: number): number =>
  Math.max(start, Math.min(Math.max(desired, start + 1), next));

const vocalsTrack = (
  lines: LyricLine[],
  tempo: TempoMap,
  options: GroupPhrasesOptions,
): MidiEvent[] => {
  const events: TimedEvent[] = [];
  const push = (tick: number, priority: number, bytes: Buffer): void => {
    events.push({ tick, priority, order: events.length, bytes });
  };

  push(0, TEXT, metaEvent(META_TRACK_NAME, Buffer.from(VOCALS_TRACK_NAME, "utf8")));

  // Only lines that carry at least one word can be sung; drop the rest before phrasing so a phrase is
  // never empty.
  const words = (line: LyricLine): string[] => line.text.split(/\s+/).filter(Boolean);
  const phrases = groupPhrases(
    lines.filter((line) => words(line).length > 0),
    options,
  );

  for (let p = 0; p < phrases.length; p++) {
    const phrase = phrases[p];
    const startTick = tempo.msToTick(phrase.startMs);
    // Phrases never overlap: the marker stops at the next phrase's start at the latest.
    const nextStart = phrases[p + 1]
      ? tempo.msToTick(phrases[p + 1].startMs)
      : Number.MAX_SAFE_INTEGER;
    const endTick = offTick(startTick, tempo.msToTick(phrase.endMs), nextStart);

    push(startTick, ON, noteOn(PHRASE_NOTE));
    push(endTick, OFF, noteOff(PHRASE_NOTE));

    for (let l = 0; l < phrase.lines.length; l++) {
      const line = phrase.lines[l];
      const parts = words(line);
      // Spread the line's words evenly over the time it holds — LRC times lines, not words.
      const slot = Math.max(lineEndMs(phrase, l) - line.time, 0) / parts.length;

      const ticks = parts.map((_, i) => tempo.msToTick(line.time + i * slot));

      for (let i = 0; i < parts.length; i++) {
        const tick = ticks[i];
        const desired = tempo.msToTick(line.time + (i + WORD_NOTE_RATIO) * slot);
        const next = ticks[i + 1] ?? endTick;

        push(tick, TEXT, metaEvent(META_LYRIC, Buffer.from(parts[i], "utf8")));
        push(tick, ON, noteOn(VOCAL_NOTE));
        push(offTick(tick, desired, next), OFF, noteOff(VOCAL_NOTE));
      }
    }
  }

  events.sort((a, b) => a.tick - b.tick || a.priority - b.priority || a.order - b.order);

  return events.map(({ tick, bytes }) => ({ tick, bytes }));
};

const isVocals = (data: Buffer): boolean =>
  readTrackName(readTrackEvents(data)) === VOCALS_TRACK_NAME;

/**
 * Inject lyrics into a `notes.mid` as a `PART VOCALS` track: an `FF 05` lyric per word, a vocal note
 * (60) under each, and the phrase marker note (105) spanning every phrase — the shape Clone Hero needs
 * to actually show the lyrics. Word timings come from the file's REAL tempo map (every `FF 51` event),
 * so they stay in sync across tempo changes.
 *
 * Idempotent: an existing `PART VOCALS` track is REPLACED (matched by its `FF 03` track name, not a
 * byte scan). Every other track is written back verbatim, and the header's track count — and, when a
 * format-0 file gains its second track, the format — is corrected.
 *
 * Throws `MidiParseError` when the buffer is not a readable MIDI file.
 */
export const injectMidiLyrics = (
  buffer: Buffer,
  lines: LyricLine[],
  options: GroupPhrasesOptions = {},
): Buffer => {
  const file: MidiFile = parseMidiFile(buffer);
  const tempo = midiTempoMap(file);
  const track = buildTrackChunk(vocalsTrack(lines, tempo, options));

  const existing = file.chunks.findIndex(
    (chunk) => chunk.type === "MTrk" && isVocals(chunk.data),
  );

  if (existing !== -1) {
    file.chunks[existing] = track;
  } else {
    file.chunks.push(track);
    // A format-0 file holds exactly one track; adding ours makes it a format-1 (multi-track) file.
    if (file.format === 0) file.format = 1;
  }

  return serializeMidiFile(file);
};
