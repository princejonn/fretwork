/**
 * A byte-wise Standard MIDI File builder for the tests — deliberately a SECOND, independent
 * implementation (its own VLQ encoder, its own chunk layout), so a test that reads a fixture back with
 * `midi-file.ts` cross-checks the real reader/writer instead of agreeing with itself.
 */

/** Variable-length quantity, hand-rolled (do not import the production encoder here). */
const vlq = (value: number): number[] => {
  const bytes = [value & 0x7f];
  let rest = value >>> 7;
  while (rest > 0) {
    bytes.push((rest & 0x7f) | 0x80);
    rest >>>= 7;
  }
  return bytes.reverse();
};

export interface FixtureEvent {
  /** Ticks since the previous event in this track. */
  delta: number;
  /** The event itself (status + params / `FF …`), without the delta. */
  bytes: number[];
}

export const trackName = (name: string): number[] => {
  const text = [...Buffer.from(name, "utf8")];
  return [0xff, 0x03, ...vlq(text.length), ...text];
};

export const tempoMeta = (usPerQuarter: number): number[] => [
  0xff,
  0x51,
  0x03,
  (usPerQuarter >> 16) & 0xff,
  (usPerQuarter >> 8) & 0xff,
  usPerQuarter & 0xff,
];

export const noteOn = (note: number, velocity = 100): number[] => [0x90, note, velocity];
export const noteOff = (note: number): number[] => [0x80, note, 0];

/** One `MTrk` chunk: events + the mandatory `FF 2F 00` end-of-track. */
export const buildTrack = (events: FixtureEvent[]): Buffer => {
  const data: number[] = [];
  for (const event of events) data.push(...vlq(event.delta), ...event.bytes);
  data.push(0x00, 0xff, 0x2f, 0x00);

  const header = Buffer.alloc(8);
  header.write("MTrk", 0, "ascii");
  header.writeUInt32BE(data.length, 4);

  return Buffer.concat([header, Buffer.from(data)]);
};

export interface MidiFixture {
  format?: number;
  division?: number;
  tracks: Buffer[];
}

export const buildMidi = ({
  format = 1,
  division = 480,
  tracks,
}: MidiFixture): Buffer => {
  const header = Buffer.alloc(14);
  header.write("MThd", 0, "ascii");
  header.writeUInt32BE(6, 4);
  header.writeUInt16BE(format, 8);
  header.writeUInt16BE(tracks.length, 10);
  header.writeUInt16BE(division, 12);

  return Buffer.concat([header, ...tracks]);
};

/** The usual Clone Hero shape: a tempo track + one instrument track. `tempos` are `[tick, usPerQuarter]`. */
export const buildStandardMidi = (
  tempos: [number, number][] = [[0, 500_000]],
  division = 480,
): Buffer => {
  let last = 0;
  const tempoEvents: FixtureEvent[] = tempos.map(([tick, us]) => {
    const delta = tick - last;
    last = tick;
    return { delta, bytes: tempoMeta(us) };
  });

  return buildMidi({
    division,
    tracks: [
      buildTrack([{ delta: 0, bytes: trackName("tempo") }, ...tempoEvents]),
      buildTrack([
        { delta: 0, bytes: trackName("PART GUITAR") },
        { delta: 0, bytes: noteOn(96) },
        { delta: division, bytes: noteOff(96) },
      ]),
    ],
  });
};
