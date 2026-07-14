import { describe, expect, it } from "vitest";
import {
  buildMidi,
  buildStandardMidi,
  buildTrack,
  noteOff,
  noteOn,
  trackName,
  type FixtureEvent,
} from "./__fixtures__/midi";
import {
  injectMidiLyrics,
  PHRASE_NOTE,
  VOCAL_NOTE,
  VOCALS_TRACK_NAME,
} from "./inject-midi";
import { MidiParseError } from "./midi-error";
import { parseMidiFile, readTrackEvents, readTrackName } from "./midi-file";
import { removeMidiLyrics } from "./remove-midi";

/** Invented placeholder lyrics. */
const lines = [
  { time: 1_000, text: "alpha beta" },
  { time: 2_000, text: "gamma" },
];

/** A `PART VOCALS` track playing the given pitches — one note each, back to back. */
const vocalsTrack = (pitches: number[]): Buffer => {
  const events: FixtureEvent[] = [{ delta: 0, bytes: trackName(VOCALS_TRACK_NAME) }];
  for (const pitch of pitches) {
    events.push(
      { delta: 0, bytes: noteOn(pitch) },
      { delta: 120, bytes: noteOff(pitch) },
    );
  }
  return buildTrack(events);
};

/** A MIDI whose second track is a `PART VOCALS` playing the given pitches. */
const withVocals = (pitches: number[]): Buffer =>
  buildMidi({
    tracks: [buildTrack([{ delta: 0, bytes: trackName("tempo") }]), vocalsTrack(pitches)],
  });

const trackNames = (midi: Buffer): (string | null)[] =>
  parseMidiFile(midi)
    .chunks.filter((chunk) => chunk.type === "MTrk")
    .map((chunk) => readTrackName(readTrackEvents(chunk.data)));

describe("removeMidiLyrics", () => {
  it("removes the PART VOCALS track we wrote — back to byte-identical", () => {
    const original = buildStandardMidi();

    const injected = injectMidiLyrics(original, lines);
    expect(trackNames(injected)).toContain(VOCALS_TRACK_NAME);

    const removal = removeMidiLyrics(injected);

    expect(removal.status).toBe("removed");
    if (removal.status !== "removed") throw new Error("unreachable");
    // Every other chunk is written back verbatim and the header's track count is recomputed, so the
    // undo lands exactly on the file we started from.
    expect(removal.buffer).toEqual(original);
  });

  it("fixes the header's track count", () => {
    const injected = injectMidiLyrics(buildStandardMidi(), lines);
    expect(injected.readUInt16BE(10)).toBe(3);

    const removal = removeMidiLyrics(injected);

    if (removal.status !== "removed") throw new Error(`unexpected ${removal.status}`);
    expect(removal.buffer.readUInt16BE(10)).toBe(2);
    expect(trackNames(removal.buffer)).toEqual(["tempo", "PART GUITAR"]);
  });

  it("REFUSES a charted vocals melody (4+ distinct pitches below 100)", () => {
    expect(removeMidiLyrics(withVocals([60, 62, 64, 65])).status).toBe("not-ours");
  });

  it("REFUSES a near-flat charted part too — any melodic pitch that isn't ours", () => {
    // A rap/chant with only two distinct pitches is still the CHARTER'S: a bare "4+ distinct pitches"
    // count would delete it, so the guard tests the pitches themselves.
    expect(removeMidiLyrics(withVocals([62, 64])).status).toBe("not-ours");
    expect(removeMidiLyrics(withVocals([VOCAL_NOTE, 62])).status).toBe("not-ours");
    expect(removeMidiLyrics(withVocals([61])).status).toBe("not-ours");
  });

  it("removes a flat track of ours, ignoring the phrase markers", () => {
    const removal = removeMidiLyrics(
      withVocals([VOCAL_NOTE, VOCAL_NOTE, PHRASE_NOTE, VOCAL_NOTE, 106]),
    );

    expect(removal.status).toBe("removed");
    if (removal.status !== "removed") throw new Error("unreachable");
    expect(trackNames(removal.buffer)).toEqual(["tempo"]);
  });

  it("reports no-lyrics when there is no PART VOCALS track", () => {
    expect(removeMidiLyrics(buildStandardMidi()).status).toBe("no-lyrics");
  });

  it("is idempotent — a second removal finds nothing left", () => {
    const removal = removeMidiLyrics(injectMidiLyrics(buildStandardMidi(), lines));

    if (removal.status !== "removed") throw new Error(`unexpected ${removal.status}`);
    expect(removeMidiLyrics(removal.buffer).status).toBe("no-lyrics");
  });

  it("throws MidiParseError on a file that is not MIDI", () => {
    expect(() => removeMidiLyrics(Buffer.from("MThX definitely not midi"))).toThrow(
      MidiParseError,
    );
  });
});
