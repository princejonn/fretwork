/**
 * Lyrics injection + removal — pure library, no Electron, no IPC.
 *
 * LRC text in, Clone Hero lyric events out: `parseLrc` → `groupPhrases` → `injectChartLyrics` /
 * `injectMidiLyrics`, with `injectLyrics` as the one call the main process needs (folder + LRC → a
 * typed result). Timing goes through a REAL tempo map (`tempo-map.ts`), so lyrics stay in sync in
 * charts with tempo changes.
 *
 * `removeLyrics` is the inverse — the undo for lyrics that landed out of sync — and it REFUSES to touch
 * a charter's own vocals chart (`remove-midi.ts`).
 */
export { findSection, parseChartFile, serializeChartFile } from "./chart-file";
export type { ChartBlock, ChartFile, ChartSectionBlock } from "./chart-file";
export { errorMessage } from "./error-message";
export { findChartFiles } from "./find-chart-files";
export type { ChartFiles } from "./find-chart-files";
export { groupPhrases, lineEndMs } from "./group-phrases";
export type { GroupPhrasesOptions, LyricPhrase } from "./group-phrases";
export { injectChartLyrics, isLyricEvent } from "./inject-chart";
export { injectLyrics } from "./inject-lyrics";
export type {
  InjectedLyricsFile,
  InjectLyricsArgs,
  InjectLyricsResult,
  InjectLyricsStatus,
  LyricsFailure,
  LyricsTarget,
} from "./inject-lyrics";
export {
  injectMidiLyrics,
  PHRASE_NOTE,
  VOCAL_NOTE,
  VOCALS_TRACK_NAME,
} from "./inject-midi";
export { MidiParseError } from "./midi-error";
export type { MidiErrorCode } from "./midi-error";
export { parseMidiFile, serializeMidiFile } from "./midi-file";
export type { MidiChunk, MidiEvent, MidiFile } from "./midi-file";
export { parseLrc } from "./parse-lrc";
export type { LyricLine, ParseLrcOptions } from "./parse-lrc";
export { removeChartLyrics } from "./remove-chart";
export type { ChartRemoval } from "./remove-chart";
export { removeLyrics } from "./remove-lyrics";
export type {
  RemovedLyricsFile,
  RemoveLyricsArgs,
  RemoveLyricsResult,
  RemoveLyricsStatus,
} from "./remove-lyrics";
export { removeMidiLyrics } from "./remove-midi";
export type { MidiRemoval } from "./remove-midi";
export { chartTempoMap, createTempoMap, midiTempoMap } from "./tempo-map";
export type { TempoEvent, TempoMap } from "./tempo-map";
export { writeAtomic } from "./write-atomic";
