import { MidiParseError } from "./midi-error";
import { encodeVariableLength, readVariableLength } from "./variable-length";

export const META_TRACK_NAME = 0x03;
export const META_LYRIC = 0x05;
export const META_TEMPO = 0x51;
export const META_END_OF_TRACK = 0x2f;

/** One top-level chunk (`MTrk`, or any other type we pass through untouched). `data` excludes the
 *  8-byte chunk header. */
export interface MidiChunk {
  type: string;
  data: Buffer;
}

/** A track event at an ABSOLUTE tick. `bytes` is the complete event (running status expanded), i.e.
 *  `<status> <params>` / `FF <type> <len> <data>` / `F0|F7 <len> <data>` — never the delta time. */
export interface MidiEvent {
  tick: number;
  bytes: Buffer;
}

export interface MidiFile {
  /** 0 = single track, 1 = simultaneous tracks, 2 = independent tracks. */
  format: number;
  /** Ticks per quarter note (metrical division — SMPTE is rejected at parse time). */
  division: number;
  /** Every chunk after the header, in file order. Non-`MTrk` chunks are preserved verbatim. */
  chunks: MidiChunk[];
}

const HEADER_LENGTH = 6;
const MTRK = "MTrk";

/**
 * Parse a Standard MIDI File into its chunks. Tracks are NOT decoded here (their bytes are kept
 * verbatim, so a track we don't touch is written back byte-identical) — use `readTrackEvents` for the
 * ones you care about. Throws `MidiParseError` on anything malformed.
 */
export const parseMidiFile = (buffer: Buffer): MidiFile => {
  if (buffer.length < 8 + HEADER_LENGTH || buffer.toString("ascii", 0, 4) !== "MThd") {
    throw new MidiParseError("bad-header", "not a MIDI file (missing MThd header)");
  }

  const headerLength = buffer.readUInt32BE(4);
  if (headerLength < HEADER_LENGTH || 8 + headerLength > buffer.length) {
    throw new MidiParseError("bad-header", `bad MThd length: ${headerLength}`);
  }

  const format = buffer.readUInt16BE(8);
  const division = buffer.readInt16BE(12);
  if (division <= 0) {
    throw new MidiParseError(
      "unsupported-division",
      "SMPTE time division is not supported (no tempo map)",
    );
  }

  const chunks: MidiChunk[] = [];
  let pos = 8 + headerLength;

  while (pos < buffer.length) {
    if (pos + 8 > buffer.length) {
      throw new MidiParseError("truncated", `trailing bytes at ${pos} are not a chunk`);
    }
    const type = buffer.toString("ascii", pos, pos + 4);
    const length = buffer.readUInt32BE(pos + 4);
    const end = pos + 8 + length;
    if (end > buffer.length) {
      throw new MidiParseError(
        "truncated",
        `chunk "${type}" at ${pos} claims ${length} bytes, past the end of the file`,
      );
    }
    chunks.push({ type, data: buffer.subarray(pos + 8, end) });
    pos = end;
  }

  return { format, division, chunks };
};

/** Write a MIDI file back out. The header's track count is recomputed from the chunks, so appending or
 *  dropping a track can't desync it. */
export const serializeMidiFile = (file: MidiFile): Buffer => {
  const trackCount = file.chunks.filter((chunk) => chunk.type === MTRK).length;

  const header = Buffer.alloc(8 + HEADER_LENGTH);
  header.write("MThd", 0, "ascii");
  header.writeUInt32BE(HEADER_LENGTH, 4);
  header.writeUInt16BE(file.format, 8);
  header.writeUInt16BE(trackCount, 10);
  header.writeUInt16BE(file.division, 12);

  const parts: Buffer[] = [header];
  for (const chunk of file.chunks) {
    const chunkHeader = Buffer.alloc(8);
    chunkHeader.write(chunk.type.padEnd(4, " ").slice(0, 4), 0, "ascii");
    chunkHeader.writeUInt32BE(chunk.data.length, 4);
    parts.push(chunkHeader, chunk.data);
  }

  return Buffer.concat(parts);
};

const paramCount = (status: number): number =>
  (status & 0xf0) === 0xc0 || (status & 0xf0) === 0xd0 ? 1 : 2;

/**
 * Decode one track chunk's data into absolute-tick events, expanding MIDI running status. The
 * end-of-track meta event is consumed and NOT emitted (`buildTrackChunk` re-adds it).
 */
export const readTrackEvents = (data: Buffer): MidiEvent[] => {
  const events: MidiEvent[] = [];
  let pos = 0;
  let tick = 0;
  let running = 0;

  while (pos < data.length) {
    const delta = readVariableLength(data, pos);
    tick += delta.value;
    pos += delta.length;

    if (pos >= data.length) {
      throw new MidiParseError("truncated", `track ends after a delta time at ${pos}`);
    }

    let status = data[pos];
    if (status >= 0x80) {
      pos++;
      // A channel message arms running status; sysex/meta clear it.
      running = status < 0xf0 ? status : 0;
    } else if (running !== 0) {
      status = running;
    } else {
      throw new MidiParseError(
        "bad-track",
        `running status byte at ${pos} with no preceding status`,
      );
    }

    if (status === 0xff) {
      if (pos >= data.length) {
        throw new MidiParseError("truncated", `meta event at ${pos} has no type byte`);
      }
      const type = data[pos++];
      const len = readVariableLength(data, pos);
      pos += len.length;
      const end = pos + len.value;
      if (end > data.length) {
        throw new MidiParseError("truncated", `meta event at ${pos} runs past the end`);
      }
      const payload = data.subarray(pos, end);
      pos = end;
      if (type === META_END_OF_TRACK) break;
      events.push({
        tick,
        bytes: Buffer.concat([
          Buffer.from([0xff, type]),
          encodeVariableLength(len.value),
          payload,
        ]),
      });
      continue;
    }

    if (status === 0xf0 || status === 0xf7) {
      const len = readVariableLength(data, pos);
      pos += len.length;
      const end = pos + len.value;
      if (end > data.length) {
        throw new MidiParseError("truncated", `sysex at ${pos} runs past the end`);
      }
      events.push({
        tick,
        bytes: Buffer.concat([
          Buffer.from([status]),
          encodeVariableLength(len.value),
          data.subarray(pos, end),
        ]),
      });
      pos = end;
      continue;
    }

    const end = pos + paramCount(status);
    if (end > data.length) {
      throw new MidiParseError("truncated", `channel event at ${pos} runs past the end`);
    }
    events.push({
      tick,
      bytes: Buffer.concat([Buffer.from([status]), data.subarray(pos, end)]),
    });
    pos = end;
  }

  return events;
};

/** True when `bytes` is the meta event of the given type (e.g. `META_TEMPO`). */
export const isMetaEvent = (bytes: Buffer, type: number): boolean =>
  bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === type;

/** The payload of a meta event — the bytes after `FF <type> <length>`. */
export const metaPayload = (bytes: Buffer): Buffer => {
  const len = readVariableLength(bytes, 2);
  return bytes.subarray(2 + len.length, 2 + len.length + len.value);
};

/** Build a meta event (`FF <type> <len> <data>`). */
export const metaEvent = (type: number, payload: Buffer): Buffer =>
  Buffer.concat([
    Buffer.from([0xff, type]),
    encodeVariableLength(payload.length),
    payload,
  ]);

/** The track's `FF 03` name, or null when it has none. */
export const readTrackName = (events: MidiEvent[]): string | null => {
  const named = events.find((event) => isMetaEvent(event.bytes, META_TRACK_NAME));
  return named ? metaPayload(named.bytes).toString("utf8") : null;
};

/**
 * Serialize absolute-tick events (which MUST be sorted by tick) into an `MTrk` chunk, writing the delta
 * times and terminating the track with `FF 2F 00`.
 */
export const buildTrackChunk = (events: MidiEvent[]): MidiChunk => {
  const parts: Buffer[] = [];
  let last = 0;

  for (const event of events) {
    const delta = event.tick - last;
    if (delta < 0) {
      throw new RangeError(
        `track events must be sorted by tick (${event.tick} < ${last})`,
      );
    }
    parts.push(encodeVariableLength(delta), event.bytes);
    last = event.tick;
  }

  parts.push(Buffer.from([0x00, 0xff, META_END_OF_TRACK, 0x00]));

  return { type: MTRK, data: Buffer.concat(parts) };
};
