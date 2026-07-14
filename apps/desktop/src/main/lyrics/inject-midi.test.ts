import { describe, expect, it } from "vitest";
import {
  buildMidi,
  buildStandardMidi,
  buildTrack,
  noteOff,
  noteOn,
  tempoMeta,
  trackName,
} from "./__fixtures__/midi";
import {
  injectMidiLyrics,
  PHRASE_NOTE,
  VOCAL_NOTE,
  VOCALS_TRACK_NAME,
} from "./inject-midi";
import { MidiParseError } from "./midi-error";
import {
  isMetaEvent,
  metaPayload,
  META_LYRIC,
  parseMidiFile,
  readTrackEvents,
  readTrackName,
  type MidiEvent,
} from "./midi-file";
import type { LyricLine } from "./parse-lrc";

const lines: LyricLine[] = [
  { time: 1_000, text: "alpha beta" },
  { time: 2_000, text: "gamma" },
];

const vocalsEvents = (midi: Buffer): MidiEvent[] => {
  const file = parseMidiFile(midi);
  for (const chunk of file.chunks) {
    if (chunk.type !== "MTrk") continue;
    const events = readTrackEvents(chunk.data);
    if (readTrackName(events) === VOCALS_TRACK_NAME) return events;
  }
  throw new Error("no PART VOCALS track");
};

const lyricsOf = (events: MidiEvent[]): { tick: number; text: string }[] =>
  events
    .filter((event) => isMetaEvent(event.bytes, META_LYRIC))
    .map((event) => ({
      tick: event.tick,
      text: metaPayload(event.bytes).toString("utf8"),
    }));

const notesOf = (events: MidiEvent[], note: number): { tick: number; on: boolean }[] =>
  events
    .filter((event) => event.bytes[1] === note && (event.bytes[0] & 0xf0) !== 0)
    .filter(
      (event) => (event.bytes[0] & 0xf0) === 0x90 || (event.bytes[0] & 0xf0) === 0x80,
    )
    .map((event) => ({ tick: event.tick, on: (event.bytes[0] & 0xf0) === 0x90 }));

describe("injectMidiLyrics", () => {
  it("appends a named PART VOCALS track and fixes the header track count", () => {
    const injected = injectMidiLyrics(buildStandardMidi(), lines);
    const file = parseMidiFile(injected);

    expect(file.chunks).toHaveLength(3);
    expect(injected.readUInt16BE(10)).toBe(3);
    expect(readTrackName(readTrackEvents(file.chunks[2].data))).toBe(VOCALS_TRACK_NAME);
  });

  it("writes one lyric meta event per WORD, at the right tick", () => {
    // 480 ticks/quarter at 120 bpm → 0.96 ticks/ms. The line at 1000 ms holds until the next at
    // 2000 ms, so its two words sit 500 ms apart.
    const events = vocalsEvents(injectMidiLyrics(buildStandardMidi(), lines));

    expect(lyricsOf(events)).toEqual([
      { tick: 960, text: "alpha" }, // 1000 ms
      { tick: 1_440, text: "beta" }, // 1500 ms
      { tick: 1_920, text: "gamma" }, // 2000 ms
    ]);
  });

  it("writes a vocal note under every word and a phrase note over the phrase", () => {
    const events = vocalsEvents(injectMidiLyrics(buildStandardMidi(), lines));

    expect(
      notesOf(events, VOCAL_NOTE)
        .filter((note) => note.on)
        .map((note) => note.tick),
    ).toEqual([960, 1_440, 1_920]);
    // Every note-on is closed, and never after the next word starts.
    const vocal = notesOf(events, VOCAL_NOTE);
    expect(vocal.filter((note) => note.on)).toHaveLength(3);
    expect(vocal.filter((note) => !note.on)).toHaveLength(3);
    for (let i = 0; i + 1 < vocal.length; i += 2) {
      expect(vocal[i].on).toBe(true);
      expect(vocal[i + 1].on).toBe(false);
      expect(vocal[i + 1].tick).toBeGreaterThan(vocal[i].tick);
    }

    // One phrase: on at the first word, off at the phrase end (2000 ms + a 3 s hold = 5000 ms).
    expect(notesOf(events, PHRASE_NOTE)).toEqual([
      { tick: 960, on: true },
      { tick: 4_800, on: false },
    ]);
  });

  it("uses the real tempo map, so a lyric after a tempo change lands on the right tick", () => {
    // 120 bpm until tick 9600 (= 10 s), then 240 bpm.
    const midi = buildStandardMidi([
      [0, 500_000],
      [9_600, 250_000],
    ]);
    const events = vocalsEvents(
      injectMidiLyrics(midi, [{ time: 15_000, text: "alpha" }]),
    );

    // 9600 ticks for the first 10 s, then 5 s at 240 bpm = 9600 more. Bridge's single-bpm formula
    // would put it at 14400 — 5 s of music early.
    expect(lyricsOf(events)).toEqual([{ tick: 19_200, text: "alpha" }]);
  });

  it("replaces an existing PART VOCALS track and leaves every other track byte-identical", () => {
    const stale = buildTrack([
      { delta: 0, bytes: trackName(VOCALS_TRACK_NAME) },
      { delta: 0, bytes: noteOn(PHRASE_NOTE) },
      { delta: 240, bytes: [0xff, 0x05, 0x05, ...Buffer.from("stale")] },
      { delta: 240, bytes: noteOff(PHRASE_NOTE) },
    ]);
    const original = buildMidi({
      tracks: [
        buildTrack([
          { delta: 0, bytes: trackName("tempo") },
          { delta: 0, bytes: tempoMeta(500_000) },
        ]),
        stale,
        buildTrack([
          { delta: 0, bytes: trackName("PART GUITAR") },
          { delta: 0, bytes: noteOn(96) },
          { delta: 480, bytes: noteOff(96) },
        ]),
      ],
    });

    const injected = injectMidiLyrics(original, lines);
    const before = parseMidiFile(original);
    const after = parseMidiFile(injected);

    expect(after.chunks).toHaveLength(3);
    expect(injected.readUInt16BE(10)).toBe(3);
    // The vocals track kept its slot; the tempo and guitar tracks were not touched.
    expect(readTrackName(readTrackEvents(after.chunks[1].data))).toBe(VOCALS_TRACK_NAME);
    expect(after.chunks[0].data).toEqual(before.chunks[0].data);
    expect(after.chunks[2].data).toEqual(before.chunks[2].data);
    expect(lyricsOf(vocalsEvents(injected)).map((lyric) => lyric.text)).toEqual([
      "alpha",
      "beta",
      "gamma",
    ]);
  });

  it("is idempotent — injecting twice yields the same bytes", () => {
    const once = injectMidiLyrics(buildStandardMidi(), lines);

    expect(injectMidiLyrics(once, lines)).toEqual(once);
  });

  it("promotes a format-0 file to format 1 when it gains the vocals track", () => {
    const single = buildMidi({
      format: 0,
      tracks: [
        buildTrack([
          { delta: 0, bytes: tempoMeta(500_000) },
          { delta: 0, bytes: noteOn(96) },
          { delta: 480, bytes: noteOff(96) },
        ]),
      ],
    });

    const injected = injectMidiLyrics(single, lines);

    expect(injected.readUInt16BE(8)).toBe(1); // format
    expect(injected.readUInt16BE(10)).toBe(2); // track count
  });

  it("throws MidiParseError on a malformed MThd", () => {
    expect(() => injectMidiLyrics(Buffer.from("MThX not a midi file"), lines)).toThrow(
      MidiParseError,
    );
  });

  it("writes an empty (but valid) vocals track when there are no lyrics", () => {
    const injected = injectMidiLyrics(buildStandardMidi(), []);
    const events = vocalsEvents(injected);

    expect(lyricsOf(events)).toEqual([]);
    expect(events).toHaveLength(1); // the track name, then straight to end-of-track
  });

  it("keeps events in tick order, so every delta is non-negative", () => {
    const events = vocalsEvents(
      injectMidiLyrics(buildStandardMidi(), [
        { time: 0, text: "alpha beta gamma" },
        { time: 500, text: "delta" },
        { time: 20_000, text: "epsilon" },
      ]),
    );

    const ticks = events.map((event) => event.tick);
    expect([...ticks].sort((a, b) => a - b)).toEqual(ticks);
  });
});
