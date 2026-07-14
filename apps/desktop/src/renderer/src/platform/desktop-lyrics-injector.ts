import type { LyricsInjector } from "@fretwork/platform";

/** The renderer-side {@link LyricsInjector} — forwards to the preload IPC bridge (`window.fretwork.lyrics`,
 *  accessed lazily at call time so importing this module never touches `window` at eval time). Main does
 *  the file rewrite and returns one result per chart, so a single bad chart never fails the batch — hence
 *  no error mapping here (unlike the download service, this never rejects per chart). */
export const desktopLyricsInjector: LyricsInjector = {
  inject: (requests) => window.fretwork.lyrics.inject(requests),
  remove: (paths) => window.fretwork.lyrics.remove(paths),
};
