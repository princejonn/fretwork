/**
 * Feature flags for work that is BUILT but deliberately not exposed.
 *
 * Not a config knob — a compile-time switch, so a parked feature can't be reached by a stale setting or
 * a forgotten button.
 */

/**
 * Lyrics injection (LRCLIB → chart). **PARKED (PO, 2026-07-14).**
 *
 * Everything works EXCEPT the timing: LRCLIB times its lyrics against the COMMERCIAL recording, while a
 * Clone Hero chart's audio is a different rip, so the words land **2–6 s early — by a different amount
 * per chart**. There is no automatic correction: the only reliable signal is a vocals stem, and the
 * charts that lack lyrics are precisely the ones that lack a stem (Guitar Hero rips). A single global
 * offset still leaves every chart 1–2 s out, and hand-tuning ~100 charts by ear is exactly the chore the
 * crowd-sourced calibration is meant to remove — so we ship nothing rather than something wrong.
 *
 * **Unblocked by Phase 2 (OIDC users):** signed-in users tune an offset by ear, we store it per CHART,
 * and later users get the aggregate. Design + the provenance rules are in `TODO.md`.
 *
 * Flipping this back to `true` re-exposes: the Settings "Add missing lyrics" toggle + timing offset, and
 * the Library "Add / Re-time / Remove lyrics" actions. It also un-forces `Settings.downloadLyrics`, which
 * the settings store pins to `false` while this is off — otherwise a user who enabled it BEFORE the park
 * would keep silently injecting misaligned lyrics into every download.
 */
export const LYRICS_ENABLED = false;
