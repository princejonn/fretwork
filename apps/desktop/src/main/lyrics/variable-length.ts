import { MidiParseError } from "./midi-error";

/** A variable-length quantity is at most 4 bytes in a Standard MIDI File — 28 usable bits. */
const MAX_VALUE = 0x0fffffff;
const MAX_BYTES = 4;

/**
 * Encode a MIDI variable-length quantity: 7 payload bits per byte, the high bit set on every byte but
 * the last. Used for delta times and meta/sysex lengths.
 */
export const encodeVariableLength = (value: number): Buffer => {
  if (!Number.isInteger(value) || value < 0 || value > MAX_VALUE) {
    throw new RangeError(`variable-length value out of range: ${value}`);
  }

  const bytes = [value & 0x7f];
  let rest = value >>> 7;
  while (rest > 0) {
    bytes.push((rest & 0x7f) | 0x80);
    rest >>>= 7;
  }

  return Buffer.from(bytes.reverse());
};

export interface VariableLengthRead {
  value: number;
  /** Bytes consumed — add to the read offset. */
  length: number;
}

/** Decode a MIDI variable-length quantity starting at `offset`. */
export const readVariableLength = (
  buffer: Buffer,
  offset: number,
): VariableLengthRead => {
  let value = 0;

  for (let i = 0; i < MAX_BYTES; i++) {
    const pos = offset + i;
    if (pos >= buffer.length) {
      throw new MidiParseError("truncated", `variable-length quantity runs past the end`);
    }
    const byte = buffer[pos];
    value = (value << 7) | (byte & 0x7f);
    if ((byte & 0x80) === 0) return { value, length: i + 1 };
  }

  throw new MidiParseError(
    "bad-track",
    `variable-length quantity longer than ${MAX_BYTES} bytes at offset ${offset}`,
  );
};
