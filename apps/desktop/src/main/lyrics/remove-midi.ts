import { VOCAL_NOTE, VOCALS_TRACK_NAME } from "./inject-midi";
import {
  parseMidiFile,
  readTrackEvents,
  readTrackName,
  serializeMidiFile,
  type MidiEvent,
} from "./midi-file";

/** Notes from here up are MARKERS, not melody — the phrase note (105) and its neighbours live here. */
const MARKER_FLOOR = 100;

/** Every note pitch the track plays (note-on and note-off both name their pitch). */
const notePitches = (events: MidiEvent[]): Set<number> => {
  const pitches = new Set<number>();

  for (const { bytes } of events) {
    const status = bytes[0] & 0xf0;
    // Note-off (0x80) / note-on (0x90): `<status> <pitch> <velocity>`.
    if ((status === 0x80 || status === 0x90) && bytes.length >= 3) pitches.add(bytes[1]);
  }

  return pitches;
};

/**
 * Did WE write this `PART VOCALS` track? — the guard that stands between "undo our lyrics" and
 * "delete a charter's vocals chart", which would be unforgivable.
 *
 * Ours is SYNTHETIC: LRC times LINES, not notes, so we fabricate one note per word and they are ALL the
 * same pitch (`VOCAL_NOTE`, 60), under phrase markers (`PHRASE_NOTE`, 105). A charter's vocals part is a
 * real transcription — a MELODY, i.e. several distinct pitches.
 *
 * The test is therefore: **every melodic pitch in the track must be `VOCAL_NOTE`.** Marker notes
 * (>= `MARKER_FLOOR`) are ignored — they carry no melody. This is deliberately STRICTER than "4+
 * distinct pitches below 100 means it's the charter's": that count alone would happily delete a
 * near-flat charted part (a rap, a chant, a two-note hook), while any pitch we didn't write is proof
 * enough that the track isn't ours. Being stricter can only ever REFUSE a removal — it can never delete
 * more — and it still clears every track this codebase has ever injected (all pitch 60).
 */
const isOurVocalsTrack = (events: MidiEvent[]): boolean =>
  [...notePitches(events)].every(
    (pitch) => pitch >= MARKER_FLOOR || pitch === VOCAL_NOTE,
  );

export type MidiRemoval =
  /** Our `PART VOCALS` track was dropped — `buffer` is the rewritten file. */
  | { status: "removed"; buffer: Buffer }
  /** The `PART VOCALS` track is a real charted melody — REFUSED, nothing is written. */
  | { status: "not-ours" }
  /** The file has no `PART VOCALS` track — nothing to remove. */
  | { status: "no-lyrics" };

/**
 * The inverse of `injectMidiLyrics`: drop the `PART VOCALS` track we added from a `notes.mid` and fix
 * the header's track count (`serializeMidiFile` recomputes it), leaving every other chunk byte-identical
 * — a file we injected into round-trips back to exactly what it was.
 *
 * REFUSES (`not-ours`) when the track holds a real vocals melody — see `isOurVocalsTrack`.
 *
 * The `format` is left alone. Injecting into a format-0 file promotes it to format-1, but a format-1
 * file with a single track is perfectly legal, and we cannot know whether the promotion was ours.
 *
 * Throws `MidiParseError` when the buffer is not a readable MIDI file.
 */
export const removeMidiLyrics = (buffer: Buffer): MidiRemoval => {
  const file = parseMidiFile(buffer);

  const index = file.chunks.findIndex(
    (chunk) =>
      chunk.type === "MTrk" &&
      readTrackName(readTrackEvents(chunk.data)) === VOCALS_TRACK_NAME,
  );
  if (index === -1) return { status: "no-lyrics" };

  if (!isOurVocalsTrack(readTrackEvents(file.chunks[index].data))) {
    return { status: "not-ours" };
  }

  file.chunks.splice(index, 1);

  return { status: "removed", buffer: serializeMidiFile(file) };
};
