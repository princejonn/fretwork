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
import { MidiParseError } from "./midi-error";
import {
  buildTrackChunk,
  isMetaEvent,
  metaEvent,
  metaPayload,
  META_LYRIC,
  META_TEMPO,
  parseMidiFile,
  readTrackEvents,
  readTrackName,
  serializeMidiFile,
} from "./midi-file";

describe("parseMidiFile", () => {
  it("reads the header and every chunk", () => {
    const file = parseMidiFile(buildStandardMidi());

    expect(file.format).toBe(1);
    expect(file.division).toBe(480);
    expect(file.chunks).toHaveLength(2);
    expect(file.chunks.every((chunk) => chunk.type === "MTrk")).toBe(true);
  });

  it("throws bad-header on a file that is not MIDI", () => {
    const err = (): unknown =>
      parseMidiFile(Buffer.from("this is not a midi file at all"));

    expect(err).toThrow(MidiParseError);
    expect(err).toThrow(/missing MThd/);
    try {
      err();
    } catch (caught) {
      expect((caught as MidiParseError).code).toBe("bad-header");
    }
  });

  it("throws bad-header on a truncated header", () => {
    expect(() => parseMidiFile(Buffer.from("MThd"))).toThrow(MidiParseError);
  });

  it("throws unsupported-division for an SMPTE time division", () => {
    const midi = buildStandardMidi();
    midi.writeInt16BE(-3840, 12); // SMPTE: negative frames-per-second

    try {
      parseMidiFile(midi);
      expect.unreachable("should have thrown");
    } catch (caught) {
      expect((caught as MidiParseError).code).toBe("unsupported-division");
    }
  });

  it("throws truncated when a chunk claims more bytes than the file holds", () => {
    const midi = buildStandardMidi();
    midi.writeUInt32BE(0xffff, 18); // the first MTrk's length

    try {
      parseMidiFile(midi);
      expect.unreachable("should have thrown");
    } catch (caught) {
      expect((caught as MidiParseError).code).toBe("truncated");
    }
  });
});

describe("serializeMidiFile", () => {
  it("round-trips a file byte-for-byte", () => {
    const midi = buildStandardMidi([
      [0, 500_000],
      [1920, 400_000],
    ]);

    expect(serializeMidiFile(parseMidiFile(midi))).toEqual(midi);
  });

  it("recomputes the header track count from the chunks", () => {
    const file = parseMidiFile(buildStandardMidi());
    file.chunks.push(
      buildTrackChunk([{ tick: 0, bytes: metaEvent(0x03, Buffer.from("x")) }]),
    );

    expect(serializeMidiFile(file).readUInt16BE(10)).toBe(3);
  });
});

describe("readTrackEvents", () => {
  it("decodes absolute ticks, meta events and channel events", () => {
    const track = buildTrack([
      { delta: 0, bytes: trackName("tempo") },
      { delta: 0, bytes: tempoMeta(500_000) },
      { delta: 480, bytes: noteOn(60) },
      { delta: 240, bytes: noteOff(60) },
    ]);
    const events = readTrackEvents(
      parseMidiFile(buildMidi({ tracks: [track] })).chunks[0].data,
    );

    expect(events.map((event) => event.tick)).toEqual([0, 0, 480, 720]);
    expect(isMetaEvent(events[1].bytes, META_TEMPO)).toBe(true);
    expect([...metaPayload(events[1].bytes)]).toEqual([0x07, 0xa1, 0x20]);
    expect([...events[2].bytes]).toEqual([0x90, 60, 100]);
    // The end-of-track meta is consumed, not emitted.
    expect(events).toHaveLength(4);
  });

  it("expands running status into full events", () => {
    // Two note-ons, the second relying on the running status byte.
    const track = buildTrack([
      { delta: 0, bytes: [0x90, 60, 100] },
      { delta: 120, bytes: [62, 100] },
    ]);
    const events = readTrackEvents(
      parseMidiFile(buildMidi({ tracks: [track] })).chunks[0].data,
    );

    expect(events.map((event) => [...event.bytes])).toEqual([
      [0x90, 60, 100],
      [0x90, 62, 100],
    ]);
    expect(events[1].tick).toBe(120);
  });

  it("throws bad-track when a running status byte has no preceding status", () => {
    const track = buildTrack([{ delta: 0, bytes: [60, 100] }]);
    const data = parseMidiFile(buildMidi({ tracks: [track] })).chunks[0].data;

    expect(() => readTrackEvents(data)).toThrow(MidiParseError);
    expect(() => readTrackEvents(data)).toThrow(/running status/);
  });

  it("throws truncated when an event runs past the end of the track", () => {
    // A meta event whose declared length overruns the track data.
    const data = Buffer.from([0x00, 0xff, 0x05, 0x10, 0x61]);

    expect(() => readTrackEvents(data)).toThrow(MidiParseError);
  });

  it("reads a track's name", () => {
    const track = buildTrack([{ delta: 0, bytes: trackName("PART VOCALS") }]);
    const data = parseMidiFile(buildMidi({ tracks: [track] })).chunks[0].data;

    expect(readTrackName(readTrackEvents(data))).toBe("PART VOCALS");
    expect(readTrackName([])).toBeNull();
  });
});

describe("buildTrackChunk", () => {
  it("writes delta times and terminates the track", () => {
    const chunk = buildTrackChunk([
      { tick: 0, bytes: metaEvent(META_LYRIC, Buffer.from("la")) },
      { tick: 200, bytes: Buffer.from([0x90, 60, 100]) },
    ]);

    expect(chunk.type).toBe("MTrk");
    expect([...chunk.data]).toEqual([
      0x00,
      0xff,
      0x05,
      0x02,
      0x6c,
      0x61, // delta 0, FF 05 len "la"
      0x81,
      0x48,
      0x90,
      0x3c,
      0x64, // delta 200 (VLQ), note on
      0x00,
      0xff,
      0x2f,
      0x00, // end of track
    ]);
  });

  it("round-trips through the reader", () => {
    const events = [
      { tick: 0, bytes: metaEvent(META_LYRIC, Buffer.from("la")) },
      { tick: 500, bytes: Buffer.from([0x90, 60, 100]) },
      { tick: 900, bytes: Buffer.from([0x80, 60, 0]) },
    ];

    expect(readTrackEvents(buildTrackChunk(events).data)).toEqual(events);
  });

  it("rejects events that are not sorted by tick", () => {
    expect(() =>
      buildTrackChunk([
        { tick: 100, bytes: Buffer.from([0x90, 60, 100]) },
        { tick: 50, bytes: Buffer.from([0x80, 60, 0]) },
      ]),
    ).toThrow(RangeError);
  });
});
