/** Why a MIDI buffer could not be read. Carried as a code so callers can branch without string-matching. */
export type MidiErrorCode =
  /** Not a Standard MIDI File — missing/short `MThd` header. */
  | "bad-header"
  /** Structurally invalid track data (e.g. running status with no preceding status byte). */
  | "bad-track"
  /** An event or chunk claims more bytes than the file holds. */
  | "truncated"
  /** SMPTE (frames-per-second) division — there is no tempo map to build from. */
  | "unsupported-division";

/** Thrown by the MIDI reader/writer. Never thrown out of `injectLyrics` — it turns it into a failure. */
export class MidiParseError extends Error {
  readonly code: MidiErrorCode;

  constructor(code: MidiErrorCode, message: string) {
    super(message);
    this.name = "MidiParseError";
    this.code = code;
  }
}
