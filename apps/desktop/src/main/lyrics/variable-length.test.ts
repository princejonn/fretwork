import { describe, expect, it } from "vitest";
import { MidiParseError } from "./midi-error";
import { encodeVariableLength, readVariableLength } from "./variable-length";

describe("encodeVariableLength", () => {
  // The canonical table from the Standard MIDI File spec.
  it.each([
    [0x00000000, [0x00]],
    [0x00000040, [0x40]],
    [0x0000007f, [0x7f]],
    [0x00000080, [0x81, 0x00]],
    [0x00002000, [0xc0, 0x00]],
    [0x00003fff, [0xff, 0x7f]],
    [0x00004000, [0x81, 0x80, 0x00]],
    [0x00100000, [0xc0, 0x80, 0x00]],
    [0x001fffff, [0xff, 0xff, 0x7f]],
    [0x00200000, [0x81, 0x80, 0x80, 0x00]],
    [0x08000000, [0xc0, 0x80, 0x80, 0x00]],
    [0x0fffffff, [0xff, 0xff, 0xff, 0x7f]],
  ])("encodes %i", (value, bytes) => {
    expect([...encodeVariableLength(value)]).toEqual(bytes);
  });

  it("rejects negative, fractional and oversized values", () => {
    expect(() => encodeVariableLength(-1)).toThrow(RangeError);
    expect(() => encodeVariableLength(1.5)).toThrow(RangeError);
    expect(() => encodeVariableLength(0x10000000)).toThrow(RangeError);
  });
});

describe("readVariableLength", () => {
  it("round-trips every encoded value and reports the bytes consumed", () => {
    for (const value of [0, 1, 127, 128, 8192, 0x0fffffff]) {
      const encoded = encodeVariableLength(value);
      expect(readVariableLength(encoded, 0)).toEqual({
        value,
        length: encoded.length,
      });
    }
  });

  it("reads from an offset, leaving the rest of the buffer alone", () => {
    const buffer = Buffer.from([0xaa, 0x81, 0x00, 0xbb]);

    expect(readVariableLength(buffer, 1)).toEqual({ value: 128, length: 2 });
  });

  it("throws when the quantity runs past the end of the buffer", () => {
    expect(() => readVariableLength(Buffer.from([0x81]), 0)).toThrow(MidiParseError);
    expect(() => readVariableLength(Buffer.from([0x81]), 0)).toThrow(/past the end/);
  });

  it("throws when the quantity is longer than four bytes", () => {
    const buffer = Buffer.from([0xff, 0xff, 0xff, 0xff, 0x7f]);

    expect(() => readVariableLength(buffer, 0)).toThrow(MidiParseError);
  });
});
