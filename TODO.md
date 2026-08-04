# Fretwork — TODO

Outstanding work + open threads. **Context may be cleared between tasks at any time** — so anything
unfinished, and every aside raised mid-task, gets a line here the moment it comes up, and survives the
clear. `CLAUDE.md` = durable project facts; **this file = what's still pending**. `.tmp/docs/worklog.md`
is the chronological _done_ + decisions history (read it after a compact to catch up).

Discipline: add a line as soon as a thread is raised; tick/delete it when done (move milestones to the
worklog). Keep it current — same reflex as committing.

**⚠ THIS FILE IS THE ROADMAP.** `CLAUDE.md` carries **no status** — no roadmap, no phases, no
DONE/PENDING (it went stale twice and misled us: it claimed caching + setlist/DLC ingestion were pending
long after both shipped, and that Electron phases 6–8 "remained" after all three had). Anything with a
done/pending/next quality belongs **here** (pending) or in the **worklog** (done). Before quoting status
from anywhere, verify it against the code.

---

# 🗺 ROADMAP

**Where we are:** the proxy (catalog + enrichment + search/browse + caching + setlists/DLC + festival)
and the client (web + desktop: browse/search, player, downloads + bulk download, local-library
installed-matching, 12 locales, mac/win/linux packaging) are all **built and committed**. Everything
below is what's left.

### 1. NEXT — Deploy the proxy 🚀

The real unlock, and it gates most of the rest. Everything is built but points at `localhost:53000`:
the packaged desktop app is not distributable until there's a real origin. Design already exists in
`CLAUDE.md` ("Deploy": Podman + Caddy + Hetzner, DNS via Gandi, port 3000, liveness-only `/health`,
sliding rate limit). Ships with: swap the renderer's `API_BASE_URL` **and** the CSP's `API_ORIGIN`
(`apps/desktop/src/main/protocol.ts`) to the deployed origin; prod CDN storage (below).

### 2. Bridge feature parity (see the section below for the VERIFIED state of each)

Video-background download (a live bug — dead toggle) · "No BG" filter (client-only) · lyrics (unscoped)
· art (needs an inspect).

### 3. Users — OIDC IdP (Phase 2)

Login + subscriptions + cross-device sync. The proxy becomes a resource server; v1's public
browse/search/download and the desktop local-library features are NOT gated by it. Unlocks the two
deferred backlog items below ("play this next" sync, multi-country enrichment) — **and the
crowd-sourced lyric-offset calibration, which is the only automatic fix for the lyrics misalignment
that currently blocks that feature** (design under "Lyrics" below; needs a per-user offset store, so it
cannot ship before users do).

## Backlog (moved out of CLAUDE.md — no home in a facts file)

- **"Play this next" list** — a personal reminder/queue the PO builds while mobile ("out and about"),
  to play later. v1 can be device-local (localStorage web / local store desktop, **no auth needed**);
  cross-device (add on phone → play on desktop) needs sync → rides Phase 2 (OIDC IdP + per-user data).
  Decide storage + shape (ordered list of songKeys) when picked up.
- **Multi-country enrichment (needs `User.country` + `User.locale`)** — provider storefronts are
  **hardcoded to US** in the enrichment clients (Apple's `country` param, Odesli's `userCountry`), which
  resolves wrong links for non-US users. ⚠ **When building this, first audit the enrichment clients for
  ALL hardcoded storefront/country/region values — more may have been added since this note.** Fix:
  query US first, then the DISTINCT set of countries our users actually have — so the `User` entity
  (lands with Phase 2) needs a `country` (and probably `locale`) column to source that set from the DB.
  `SongLink` already carries a `country` column (`NOT NULL DEFAULT 'US'`), so today's links are all
  stamped US; the remaining work is (a) query the extra countries, (b) widen the unique constraint from
  `(song, provider)` to `(song, provider, country)` so markets coexist, (c) serve with the caller's
  country → US fallback. Deferred until users exist.
- **i18n native review** — all 12 locales are at full parity, but non-English copy is machine-quality
  (two sweeps). A native-speaker pass is the only outstanding i18n work.
- **App icon** — the packaged desktop app still ships the default Electron icon.

---

## Downloads manager (Phase 6b) + BULK download — COMMITTED (`e4db433`, 2026-07-13), PO-VERIFIED ✅

Full download-management UX (desktop) + bulk download (setlist/album/artist). The `DownloadProvider`
(from 6a) is the store. Committed with tests + the full locale pass (`2ab0592`). See the worklog.
**PO-verified end-to-end (2026-07-13):** downloaded a song → rescan flipped it to installed → Clone
Hero found it. The download → contentKey-match chain works; nothing outstanding here.

- [x] **Downloads page** (`/downloads`) — `ui/DownloadsTable`: one row per attempt (title · artist/charter ·
      status), **"Clear successful"** + **"Clear all"** (clear-all keeps in-flight rows). Bound to the store.
- [x] **Top-right entry button** (`DownloadIndicatorContainer`) in the new `AppShell.headerAction` slot
      (beside search, desktop + mobile) — badged with the count, → `/downloads`. Shown only while `visible`
      (any active OR uncleared-failed); hidden otherwise.
- [x] **Bottom status widget** (`ui/DownloadStatusBar` via `DownloadStatusBarContainer`) — MiniPlayer-style
      fixed bottom-right: counter + indeterminate bar while active, click → `/downloads`. **MiniPlayer stacks
      ABOVE it** via a new `MiniPlayer.bottomOffset` (Shell passes 72 when the widget is visible). Same
      visibility rule.
- **Store:** `DownloadProvider` holds `items: DownloadItem[]` (newest-first, status downloading/done/error),
  `active`/`failed`/`visible`, `download` (enqueues + runs + rescans on success), `clearSuccessful`/`clearAll`.
  `already-exists` → done (no false failure). No nav item (top-bar button + widget are the entry points).
- **✅ PO-verified (2026-07-13):** download → snackbar "1 downloaded" → rescan → installed badge →
  Clone Hero found the chart. Installed-detection-after-download chain confirmed working.
- **Per-byte progress: NOT WANTED (PO 2026-07-12).** **Deferred:** cancel/retry.
- **DONE in the commit sweep:** stories/tests (BulkDownloadButton, DownloadStatusBar, DownloadProvider,
  useCollectionSongs, GlobalSearchContainer) + all 12 locales (`2ab0592`).

## Setlists: dead entries + tree-duplicates — FIXED, COMMITTED (`ab1a80e`, 2026-07-13) ✅

PO hit "songs" in setlists that can't be clicked (no art/instruments) — e.g. RB4 "Recession by Noelle
LeBlanc". Diagnosed: of 26,053 setlist entries, 145 were unmatched; **141 legitimately uncharted** (no
chart on enchor) and **3 real matcher misses** — the curated tracklist credits the FEATURED artist as
primary while the catalog credits the real primary with a `(feat. …)` clause in the NAME.

- [x] **Feat.-aware matching** (`setlist/match-catalog.ts`) — third fallback: index by folded base name
      (trailing `feat.`/`ft.`/`featuring` clause stripped) carrying primary + featured artists; match only
      if the curated artist is the primary OR a credited feature. Explicitly does NOT treat non-feat
      parentheticals as features (guards the real "Uptown Funk (… **Cover**)" false positive).
- [x] **Uncharted entries hidden** (PO call) — `setlist-songs-handler` serves only `song_id IS NOT NULL`;
      `refresh-setlist-counts` counts only matched, so `song_count` agrees with what's shown.
- [x] Rebuilt (`run-setlists.ts`): unmatched 145 → **142**; proxy green (219 tests).
- ⚠ **NOTE: shared with the FESTIVAL worker** — `matchSong` + `refreshSetlistCounts` are also used by
  `festival/build-festival.ts`, so festival leaves now hide their uncharted rows too (consistent, but
  it wasn't setlist-only).
- [x] **Tree-duplicates FIXED (7 → 0).** Root cause was an identity mismatch INSIDE `build-setlists`, not a
      missing dedupe: the chart loop already implements "wiki wins" (a wiki-listed song goes to `official`,
      not `store`) but tested membership with the raw **`song_key`**, while the wiki loop resolved via
      **`matchSong`**. Those disagree on exactly the feat.-artist case → the chart landed in `store`, the
      wiki row in `official`, and the parent union showed both. Fix: resolve every wiki entry to a catalog
      **songId** up front and key BOTH loops on it (`matchSong` is the single identity). PO call honoured —
      the wiki's placement wins (`official`); the song no longer appears under the chart's `store` tag.
      Verified: `setlistSongs` 25773 → 25766, tree-dupes 0, RB4 "Recession" now one row in `— official`.

## Apple Music API (keyed) for richer matching — FUTURE (PO idea, 2026-07-13)

PO: with an Apple Developer account, could we hit a richer Apple API at ingest — normalise the chart's
artist/title, search Apple, and take the metadata from there? Slower ingest, accepted.

- **Yes, and it's already the documented upgrade path**: `CLAUDE.md` notes artist artwork is the one thing
  the KEYLESS iTunes Search API can't give us (we use Deezer `picture_xl` instead); Apple artist artwork
  lives behind the **keyed Apple Music / MusicKit API (JWT, needs a paid Developer account)**. A key would
  unlock artist art + richer/canonical metadata (ISRC, canonical names) and better matching.
- **But it can NOT replace enchor as the base.** The catalog is full of customs/covers/game music that
  simply isn't on Apple Music — Apple stays an ENRICHMENT provider over enchor's chart truth, not the
  source of record. Our existing "Apple > Deezer" provider-priority rule already anticipates this.
- **Check before building:** (1) Apple Music API terms on _caching/storing_ catalog metadata in our DB
  (may be constrained); (2) rate limits vs a ~90k-chart ingest (pacing, like the current enrichment
  workers); (3) storefront/country — currently hardcoded US (see the multi-country backlog item).

## Desktop packaging (Phase 8) — DONE + PO-verified (2026-07-13)

`apps/desktop` now packages for **mac + windows + linux**, all cross-built from a mac host.

- **`app://` protocol** (`main/protocol.ts`) — the packaged renderer can't load over `file://` (blocks
  fetch + can't resolve the absolute `/locales` paths the i18n http-backend uses). Registered as a
  privileged scheme (standard/secure/supportFetchAPI) and serves `out/renderer` + `/locales`, with the
  **CSP** set as a response header. HashRouter keeps every route on one document, so the handler only
  ever serves real files.
- ⚠ **CSP is the thing that bites** (dev has NO CSP, so a missing origin only breaks the _packaged_
  app — silently). Image hosts, by kind: `*.enchor.us` (album art `files.` AND instrument icons
  `static.`), `*.dzcdn.net` / `*.mzstatic.com` (Deezer/Apple artist + cover enrichment), and the proxy
  origin (setlist art under `/cdn/…`). `frame-src` = the Deezer + Apple embed players. PO-verified all
  images load.
- **Dependency split matters for size.** The renderer bundles its own deps (Vite), so ONLY main-process
  runtime deps belong in `dependencies` (`@fretwork/core`, `parse-sng`, `scan-chart`) — everything else
  is a devDependency. Otherwise electron-builder ships the whole tree: **436 MB → 307 MB**, 115 → 24
  bundled packages.
- ⚠ **The scoped package name (`@fretwork/desktop`) breaks two electron-builder defaults**: it derives
  an invalid linux `executableName` (`@fretworkdesktop`) and a deb artifact path with a `/` in it. Both
  are pinned in `electron-builder.yml` (`executableName` + per-platform `artifactName`). The
  `artifactName` MUST carry the platform, or the mac x64 zip and win x64 zip collide and overwrite.
- Scripts: `package` (host/mac) · `package:win` · `package:linux` · `package:all` · `package:dir` (fast
  unpacked). Output → `release/` (gitignored). **Unsigned** — mac notarization needs an Apple Developer
  ID, Windows needs a cert; both deferred.
- [ ] **Follow-ups:** an app **icon** (default Electron icon today); the packaged build points at
      `http://localhost:53000` — swap the renderer's `API_BASE_URL` _and_ the CSP's `API_ORIGIN` for the
      deployed proxy at release; a **CI matrix** (macos/windows/ubuntu runners) if we'd rather not
      cross-build from a mac.

## Bridge feature parity (backlog — raised 2026-07-12)

PO wants these Bridge features; **prefer doing them automatically in the PROXY where possible** (PO's
call — "makes most sense"). Investigate each at pickup.

> **contentKey invariance (matters for all of these).** Video / album-art / lyrics enrichments do NOT
> change a chart's `contentKey` — the fingerprint is per-tier note counts + peak NPS + audio length +
> the **fret** instrument set, and scan-chart's `instruments`/`noteCounts` only ever cover the 10 fret
> instruments (vocals/lyrics are separate `hasVocals`/`hasLyrics` booleans, video/art are just files).
> So these edits change only the **md5**, never the contentKey → installed-matching keeps working with
> zero backend maintenance. The ONLY thing that moves contentKey is a genuine **re-chart** (different
> notes) or an **audio swap** (different length). If WE ever produce such a modified chart in the proxy,
> recompute its contentKey and store it as an **additional** variant key — do NOT overwrite the original
> (users who still have the unmodified enchor copy would then only match via the trigram name-fallback).
> Corollary: **md5 adds no matching coverage** (every md5 hit is already a contentKey hit, and they're
> OR'd so md5 can't even refine a contentKey false-positive) — kept only for future non-matching uses
> (enchor's canonical file id, post-download integrity check, content-addressing if we ever host files).

**⚠ VERIFIED against the code 2026-07-13** (a stale roadmap line had listed two BUILT things as pending —
never quote a roadmap without checking; see the corrected roadmap in `CLAUDE.md`). Findings below.

- [x] **Video-background download — DONE (2026-07-13).** It was a **dead toggle**: `downloadVideos` was
      exposed in the UI (default true) but read ZERO times in the download path, so video charts always
      came down `_novideo`. Verified live that enchor serves the with-video chart at the un-suffixed
      `<base>/<md5>.sng` (200; 46 MB vs 1.6 MB for `_novideo`). Fix: proxy exposes `videoDownloadUrl` on
      the chart DTO — **derived at projection time** from `md5` + `hasVideoBackground` (no second column,
      so **no migration**), null when there's no video; `DownloadProvider` picks it when `downloadVideos`
      is on (client never string-strips `_novideo` — the proxy owns media URLs). PO call: **default stays
      ON** (Bridge parity; ~7.4% of charts have video). Installed-matching unaffected (`contentKey` is
      video-invariant; the scanner strips video files). Tests pin all three cases.
- [ ] **"No BG" filter — BACKEND ALREADY DONE; client-only gap.** `flagFilterSchema` (contract
      `flags.ts`) is **tri-state** per flag (`z.boolean().nullish()`), so `hasVideoBackground: false`
      ("no background") is ALREADY a supported search filter server-side. The gap is purely UI: the client
      maps its flag multi-select with `Object.fromEntries(flags.map((f) => [f, true]))`
      (`hooks/useSearchControls.ts`), so it can **only ever send `true`** — there's no way to express a
      NEGATED flag. Fix = a client affordance for "not X" (tri-state chips, or a dedicated "No BG"
      toggle that sends `hasVideoBackground: false`). No proxy work. Also worth confirming what Bridge's
      filter actually excludes (video bg only, or any background image?).

### ✅ Bridge SCOPED — read its source at `../Bridge` (2026-07-13). No more guessing.

> ⚠ **The "prefer doing it in the PROXY" instinct does NOT hold for lyrics/art.** We are a metadata-only
> proxy: we never host or modify chart files, and downloads go **straight from the client to enchor's
> CDN**. So the **injection half is inherently CLIENT-SIDE (desktop main, at download time)**. The proxy
> can only supply the DATA (the LRCLIB match, the art URL) — i.e. our existing enrichment pattern.

- [ ] **Art — Bridge = `src-electron/ipc/art-studio/`.** It searches the **keyless iTunes Search API**
      (`itunes.apple.com/search?entity=album`) for album art, then `downloadImage()` **writes the image
      INTO the chart folder**. ✅ **Cheap for us: we skip Bridge's entire search half** — we ALREADY enrich
      the album art URL onto every song (Deezer `cover_xl` / Apple `artworkUrl100`→600 on `Album.artUrl`,
      propagated to songs). So this is just: at download time, fetch our known `artUrl` and write it into
      the chart folder (`album.png`). A small `apps/desktop/src/main/downloader.ts` change + a setting.
      Gate on a `downloadAlbumArt` pref. **Recommended next — best value/effort left.**
- [~] **Lyrics — BUILT, but MISALIGNED. Auto-injection does NOT work yet (2026-07-14).**
  LRCLIB synced lyrics, enriched by the proxy and injected into charts by the desktop (at download
  time + an "Add lyrics" pass over the installed library). The MECHANICS are correct and verified —
  tempo map, MIDI/`.chart` encoding, `contentKey` invariance, never-overwrite gate. **The TIMING is
  not.** Detail + the false-positive story: `.tmp/docs/worklog.md` (2026-07-14) + CLAUDE.md "Lyrics".
  - [ ] 🔴 **THE BLOCKER — LRC timing ≠ chart audio timing.** LRCLIB timestamps are anchored to the
        **commercial recording**; a Clone Hero chart's audio is a different rip. Measured against charts
        where the CHARTER's own melody is ground truth, the words land **2–6 s early, varying per chart**
        (The Outsider −2.1s · School's Out −3.0s · All My Life −3.9s · Sweet Emotion −5.1s).
        **No automatic fix is available:** the only reliable signal is a **vocals stem** (Bridge detects
        vocal onset with ffmpeg) — and of the 106 charts we injected, **exactly 2 have one**. That's
        structural, not luck: charts WITHOUT lyrics are Guitar Hero rips (guitar/rhythm/song stems, no
        vocals track); charts WITH a vocals stem are Rock Band rips that already have lyrics and we skip.
        **The charts that need lyrics are precisely the ones we cannot align.** Deriving the offset from
        `chart_length − lrclib_duration` was tested and FAILS (predicts −9s where the truth is −3.0s;
        duration diffs include outro/fade, not just lead-in).
        ⚠ **Beware circular verification.** Two of my "proofs" were vacuous: a tick round-trip only shows
        `msToTick`/`tickToMs` are inverses (not that they map to true audio time), and a "ground truth"
        check compared OUR injection against the LRC it came from. Ground truth = a chart with a real
        charted MELODY (≥4 distinct pitches); ours is a flat note-60 + phrase-105.
  - [~] **Offset plumbing — BUILT. Per-chart offset UI — deliberately NOT BUILT (PO, 2026-07-14).**
    Built and working: `Settings.lyricsOffsetMs` (global, positive = later) with a field in Settings →
    Downloads; `Settings.lyricsOffsets` (per-chart override, keyed by `contentKey`), honoured by BOTH
    the download path and the Library "Re-time lyrics" re-inject; and a REMOVE pass (guarded — a
    `PART VOCALS` with a real melody is the CHARTER's and is never deleted; verified byte-exact on the
    real library). `downloadLyrics` is back to **default OFF**.
    ⚠ **Read this before assuming the offset is usable:**
    - **`Settings.lyricsOffsets` is READ but never WRITTEN — there is no per-chart UI.** It is dead from
      the user's side. `use-library-lyrics.ts` + `DownloadProvider.tsx` consume it; nothing sets it.
    - **The global field is gated on `downloadLyrics`** (`DownloadPreferences.tsx`), so today an offset
      can't be set without first enabling download-time injection. Backwards — ungate it if this is ever
      revived.
    - **PO's call: PARK IT (2026-07-14).** A global offset still leaves every chart 1–2 s out (the real
      offsets span 2–6 s and differ per chart), and tuning ~100 charts by ear is precisely the chore the
      crowd-sourced calibration below exists to eliminate. The PO REMOVED the 106 injected charts, so
      nothing is in a bad state. **Don't build the per-chart UI as a stopgap — do the calibration.**
  - [ ] ⭐ **AUTOMATIC OFFSET VIA CROWD-SOURCED CALIBRATION (PO, 2026-07-14) — rides Phase 2 (OIDC users).**
        The real fix. A signed-in user tunes a chart's offset by ear; we store it; every later user who
        downloads that chart gets an offset that probably just works. Turns a per-user chore into a
        one-time, catalog-wide calibration.
    - **Key on the CHART, not the song.** The offset is a property of _that chart's audio rip_ — two
      charts of the same song can have different audio (and thus different offsets), while the LRC is
      song-level. Use `chart_id` (or `content_key`, which is rip-stable and survives our own injection).
    - **Also key on the LRC.** Tie the offset to the `lrclib_id` it was tuned against — if the song
      re-matches to a different LRCLIB record, the old offsets are meaningless and must not be inherited.
    - **PROVENANCE IS THE WHOLE GAME (PO called this out).** Every stored offset carries a `source`:
      - **`user`** — a human tuned it by ear. The only thing that may set the value.
      - **`confirmed`** — a human was served an offset and explicitly said _"this is correct"_ (PO,
        2026-07-14). Real evidence: someone listened and verified. Distinct from silence — **passive
        non-adjustment must NEVER count**, since users ignore things they don't care about.
      - **`derived`** — we served a computed guess. **Never fed back into the aggregate.** Otherwise the
        derived value is written back, re-averaged, and the estimate collapses onto its own output: a
        feedback loop that looks like consensus but is just our first guess echoing, gaining confidence
        while carrying no new information.
    - ⚠ **Confirmations raise CONFIDENCE, they must not ANCHOR the value.** A `confirmed` row agrees with
      whatever we served, so counting confirmations as offset samples would pin the median to the first
      estimate and make a slightly-wrong seed self-reinforcing (people accept "close enough"). So:
      **compute the median over `user` rows only; use `confirmed` purely as a confidence/quorum boost**
      (e.g. 1 tune + 2 confirmations clears the floor). Store the offset each confirmation was made
      AGAINST, so a confirmation of a value we no longer serve is identifiable and can be discounted.
    - **UX for it:** after a chart is injected with a derived offset, ask once — _"did the lyrics line
      up?"_ → **[Yes, correct]** (`confirmed`) / **[Adjust…]** (`user`). Anything else is silence.
    - **Aggregate with a MEDIAN (or trimmed mean), not a raw mean.** One user who tunes badly — or whose
      chart is a different rip under the same key — should not move the value. Serve the aggregate only
      above a confidence floor (e.g. ≥3 independent `user` offsets, agreeing within a tolerance); below
      that, serve nothing rather than a bad guess (see the "never offer a fix we can't make" rule).
    - **Bootstrap.** Until a chart has enough `user` offsets, fall back to the global prior (the measured
      distribution centres around **+3000 ms**), clearly flagged as a guess, or serve nothing.
    - **Shape:** a `ChartLyricOffset` table (`chart_id` × `user_id` → `offset_ms`, `source`, `lrclib_id`,
      timestamps), a derived per-chart aggregate (median + n + spread) served on the chart DTO, and
      `POST /v1/charts/:id/lyric-offset` for a user's own value. Client keeps today's local
      `Settings.lyricsOffsets` as the pre-auth path and syncs it up on login.
    - ⚠ **Abuse/poisoning:** offsets are user-writable, so trim outliers and cap one row per (user, chart).
  - [ ] **Enrichment is a long tail.** Only ~250 songs are enriched so far (the coverage probe + the PO's
        library). A full catalog pass over the ~35k lyric-less songs is DAYS of background running (a
        `/api/get` miss falls through to a ~6s `/api/search`). Turn the worker on
        (`ENRICHMENT__LRCLIB__ENABLED`) and let it drain, or target a specific set with
        `runners/run-lyrics-for-songs.ts`.
- [ ] **Video-sync (NEW — wasn't on our list).** Bridge `src-electron/ipc/video-sync/YouTubeService.ts`
      downloads a **YouTube** video via **yt-dlp** and trims/syncs it with **ffmpeg** as a chart background
      — i.e. it SOURCES a background for charts that have none. Distinct from our video-background download
      (which fetches enchor's existing video; DONE). ⚠ Heavy: needs yt-dlp + ffmpeg binaries shipped, plus
      YouTube ToS/licensing questions. Deliberately parked — raise with the PO before any work.
- [ ] **Video-sync (NEW — wasn't on our list).** Bridge `src-electron/ipc/video-sync/YouTubeService.ts`
      downloads a **YouTube** video via **yt-dlp** and trims/syncs it with **ffmpeg** as a chart background
      — i.e. it SOURCES a background for charts that have none. Distinct from our video-background download
      (which fetches enchor's existing video; DONE). ⚠ Heavy: needs yt-dlp + ffmpeg binaries shipped, plus
      YouTube ToS/licensing questions. Deliberately parked — raise with the PO before any work.

## In-flight features

- **Song-detail chart sections: Downloaded → Pinned → All → Hidden (PO, 2026-08-03), building.** Bug: an
  installed chart that fails required settings landed in the `hidden` bucket (collapsed by default in
  `ChartTable`), so a downloaded-but-erroneous chart was invisible when inspecting the song. Fix + feature:
  `buildChartRows` (`packages/app/src/utils/chart-rows.ts`) now keeps an installed chart ALWAYS visible
  (`candidates = satisfiesRequired || isChartInstalled`; `hidden` = fails-required AND not-installed), and
  suppresses the pinned highlight for installed charts. `ChartTable` (`packages/ui`) grows a **Downloaded**
  section (derived from the `installed` flag, like Pinned is from `highlighted`) above Pinned/All, in both
  the stacked-card and table layouts. PO decision: **"Downloaded wins"** — mutually-exclusive sections, an
  installed chart shows under Downloaded even if it's the best pick (Pinned then holds the best NON-owned
  chart). New i18n `song.downloadedCharts` × 12 locales. `pickBestChart`/SongDetailPage header untouched.

- **Library negative-filters — BUILT (Phases 1–5, 2026-08-02), uncommitted; Phase 6 (tests) PENDING.** Desktop
  Library page now has the three filter chips (fails required / fails preferred / not by a preferred author),
  scanner emits per-instrument difficulties (`CACHE_VERSION` 3), `/library/resolve` returns catalog authors,
  predicates + `useLibraryFilters` hook + `LibraryFilterBar` wired in, i18n in 12 locales. **UI refinements
  (PO, 2026-08-03):** `LibraryFilterBar` is a segmented `ToggleButtonGroup` (matches `SortButtons` precedent,
  NOT chips); an active filter **narrows the SAME song-card grid** (feeds the bucket's distinct matched songIds
  into `useLibrarySongs` — NO separate table view), chip counts = distinct matched songs shown. Consolidated typecheck
  - desktop build GREEN; predicate logic verified against the real BTS Expert-only shape (fails required/preferred
    correctly). REMAINING: (a) **manual in-app verify** by PO (needs their real library + a sub-Expert tier in
    settings); (b) **Phase 6 test/story sweep** — pick-best-chart predicates, use-library-filters hook, scanner
    contentKey-invariance, LibraryFilterBar story/RTL, proxy resolve-library authors test. **Proxy async-mock
    blocker RESOLVED** (PO: "deal with it, fix them all", 2026-08-02): all 32 proxy test/fixture files adapted to
    `await` the now-async `@lindorm/proteus` mock factories (also absorbed a second intentional API change —
    `createMockRepository(entity?, settings?)` first arg is now an entity ctor, not seed data); full proxy suite
    green (65 files / 261 tests). Design details below (unchanged):
- **Library negative-filters — DESIGN FINAL (PO, 2026-08-02).** Desktop
  Library page gets **three** quick-filter links surfacing installed charts that fall short of settings:
  (1) **fails required** — a REQUIRED instrument/tier from settings isn't charted; (2) **fails preferred** —
  passes required but a selected (preferred) instrument/tier isn't charted (NON-OVERLAPPING with (1));
  (3) **not by a preferred author** — matched chart's catalog author not among `settings.authorPriority`.
  **Difficulty is folded into (1)/(2)** — no standalone tier picker; a song is "missing a difficulty" exactly
  when a settings instrument+tier item isn't on the chart (so it's only as opinionated as the user's settings —
  needs a sub-Expert tier configured to flag the Expert-only charts). **Client-only filtering** (settings never
  leave the client). Data sources (PO-chosen): instruments+difficulties from **the SCANNER** (covers matched +
  unmatched); authors from **the CATALOG via extending `POST /v1/library/resolve`** (rides the existing provider
  call; matched-only). Build: (a) widen **`ScannedLibraryChart`** (`packages/platform/library-scanner.ts`) with
  per-instrument difficulties — scanner (`apps/desktop/src/main/scanner.ts` ~line 85-133) already computes
  `notesData.noteCounts` inside `contentKeyOf` and DISCARDS it; expose it, **bump `CACHE_VERSION`**, keep
  `contentKey` INVARIANT. (b) `satisfiesRequired`/`satisfiesPreferred` for buckets (1)/(2) check inst+diff ONLY
  (NO author clause — authors are bucket (3)). (c) Extend `LibraryChartMatch` (`contract/library-resolve.ts`)
  with the matched chart's `authors:{id,name}[]` (NO DB migration — from existing ChartAuthor relation; batch-load,
  no N+1; remember `npm run build -w @fretwork/contract`); resolve handler + `LibraryProvider`/`LibraryEntry`
  carry them. Chip counts must agree with rendered rows (setlist "dead entries" discipline). Instrument-key
  alignment VERIFIED: scan-chart keys == proxy `/config` lookups (no normalization map needed). Motivating
  finding: **23 of 46 `.chart` files are Expert-only** (incl. all 7 BTS `oBLINKxONCEo` charts) — empty on any
  lower difficulty; surfaces via (1)/(2) when a sub-Expert tier is in settings. (No chart in the library has the
  "notes only at the end" pattern — verified across all 1707 `.mid` + 46 `.chart`; that perception was the
  missing-tier issue.)

- **Electron desktop app — PLAN READY (2026-07-10).** Full design + phased plan in
  `.tmp/docs/electron-plan.md` (architect + planner pass). v1 PUBLIC, macOS-first: reuse the web renderer
  wholesale + add download & local-library scan. Key moves: lift a source-only `packages/app` shared
  renderer; a `PlatformProvider` DI context (capability presence = the feature gate); electron-vite +
  electron-builder; HashRouter; `app://` protocol for i18n/CSP; main-process fetch of the `.sng`. **Blocked
  on decisions:** (1) confirm the `packages/app` reuse strategy → **PO confirmed (yes)**; (2) **chart-hash
  parity** → **INVESTIGATED & RESOLVED 2026-07-10** (details in the plan's decision #2): the naive
  "match `chartHash`" is wrong — enchor's `chartHash` is an md5, scan-chart v7's `.chartHash` is blake3 (name
  collision). Fix = expose `md5` on the chart DTO + scan with `scan-chart` v7 → exact `md5` match (non-video)
  with a Bridge-style fuzzy `artist|name|charter` fallback (video/foreign charts). Bridge itself doesn't
  hash-match. (3) new-dep sign-off (electron/electron-vite/electron-builder); (4) CSP allowlist. Next step is
  a design confirm on remaining opens (3)(4), then Phase 0/1.
  - **Deps APPROVED + Phase 0 DONE (2026-07-10).** PO signed off electron/electron-vite/electron-builder/
    scan-chart. `apps/desktop` scaffolded (electron 43 + **electron-vite 6.0.0-beta.1** for Vite-8 support +
    electron-builder 26); empty window boots (headless smoke test green: ESM main + **CJS** sandboxed preload +
    renderer). Opens (3) CSP + (4) [resolved] recorded in the plan. Side-effect: `npm install` exposed a stale
    `@lindorm/conduit` range → bumped proxy + api-client `^0.9.0`→`^0.10.0` (findings F19); whole repo green.
  - **⚠ Working-tree dep edits NOT committed** (per the file:-link discipline): `apps/proxy/package.json` +
    `packages/api-client/package.json` conduit `^0.10.0` bump, root lockfile. (apps/desktop + apps/web +
    packages/app/packages ARE committed — no file: links in them.)
  - **Phase 1 DONE + committed (`8819e35`).** Platform-injection seam: `@fretwork/platform` gets a `Platform`
    aggregate type; web gets `PlatformProvider`/`usePlatform` (copy of ApiClientProvider) + `browserPlatform`
    (settings + anon auth) + `AppPlatformProvider`; `use-settings` + `ChartPlayerProviderContainer` re-pointed
    off the direct `browserSettingsStore` import. Behaviour-neutral.
  - **Phase 2 DONE + committed (`cbc5633`).** Lifted the shared renderer into a new source-only
    `@fretwork/app`: moved routes/containers/player/hooks/utils + QueryProvider + platform-context (git mv);
    new `FretworkApp({platform, apiBaseUrl, router})` (BrowserRouter|HashRouter) replaces App.tsx + the web
    ApiProvider/AppPlatformProvider; `apps/web/main.tsx` is now a thin shell. Whole repo green (35 tasks).
  - **Phase 3 DONE + committed (`92ffd19`) + PO-VERIFIED (2026-07-11).** Mounted `FretworkApp` in the desktop
    renderer (HashRouter + desktop platform). Fork resolved: extracted the localStorage store + anon auth into
    `@fretwork/app` (`localSettingsStore`/`anonymousAuthService`). PO confirmed the native window shows the full
    UI (sidebar/browse/search/art) vs the live proxy. CORS was a non-issue (dev `allowOrigins:"*"`). i18n =
    en-GB only (bundled); the other 11 locales need `/locales` served → **Phase 7**.
  - **Detour (2026-07-11), all committed:** proteus 0.12 snake naming broke the DB layer → renamed 23 tables to
    snake + rewrote raw SQL (`b9f74ae`); festival cache staleness (maxAge + `no-cache="set-cookie"`) fixed
    (`e4ddeb8`); @lindorm findings moved to `/Users/jonn/Projects/lindorm/TODO-MONOREPO.md` (`f7b0f9b`).
  - **Phase 4 RESHAPED (native desktop settings) — BUILT + verified, PENDING PO VISUAL, UNCOMMITTED
    (2026-07-11).** PO pushed back on "skip": the RENDERER pick-prefs blob is genuinely fine in localStorage,
    but the desktop needs NATIVE settings (library folders + download prefs) — Bridge confirms. PO chose
    **multi-folder (Bridge-style `{path,isDefault}[]`, default=download target)** + **download prefs now**.
    Built: `@fretwork/platform` `DesktopSettingsService`/`DesktopConfig`/`LibraryFolder` cap; desktop main
    `config.ts` (userData JSON, merge-over-defaults, normalise exactly-one-default) + `ipc.ts` (config:get/set/
    pickFolder native dialog) + preload typed `window.fretwork.settings` bridge; `desktopSettingsService`
    injected into desktopPlatform; `ui` `LibraryFolders` (default-download radio) + `DownloadPreferences` dumb
    components; `@fretwork/app` `useDesktopSettings` hook + gated Settings-page section; en-GB i18n keys.
    **Then REFACTORED to localStorage (PO pref, 2026-07-11):** desktop settings DATA now lives in the SHARED
    localStorage `Settings` (extended `Settings`+`DEFAULT_SETTINGS` with `libraryFolders`/`downloadVideos`/
    `isSng`/`chartFolderName`; `LibraryFolder` moved to settings-store) via the existing `localSettingsStore`/
    `useSettings` — aligned with web, NO native JSON. Main is now STATELESS: deleted `main/config.ts`; `ipc.ts`
    = just `fs:pickFolder` (native dialog); `fileSystem` capability = `{ pickFolder }` only; preload
    `window.fretwork.fs.pickFolder`; `useDesktopSettings` reads useSettings + normalises one-default in the
    renderer; gate = `platform.fileSystem` presence. Deleted `DesktopSettingsService`/`DesktopConfig`. Verified:
    18 turbo tasks green + headless smoke (renderer mounts, fs.pickFolder bridge wired). **PO's real Songs
    folder = `/Users/jonn/Clone Hero/Songs` (1,736 songs).** PO to verify: Settings → add that folder via
    picker, mark default, toggle prefs, restart → persists (now in localStorage). Stories/tests + 11 locales at
    commit sweep.
  - **Phase 5 BUILT + VALIDATED, PENDING PO VISUAL, UNCOMMITTED (2026-07-12) — local library scan + "installed"
    matching.** Content fingerprint (`chartFingerprint` in `@fretwork/core`: per-tier `noteCount:maxNps` +
    top-level `song_length` + instrument set) matches the PO's real library. **End-to-end re-validated this
    session against the live 93,323-chart dev DB: 1,715/1,731 scanned charts (99.1%) match a catalog
    `contentKey`** — proving the proxy projection and the desktop scanner compute IDENTICAL keys. md5 fast-path
    catches 21 (byte-identical). The ~0.9% unmatched = the BACKLOG manual-matcher item. Gotchas confirmed:
    length is `ScannedChart.song_length` (TOP-LEVEL); `maxNps` coerced to `0` on BOTH sides when absent.
    - **DONE this session (all UNCOMMITTED):**
      - Contract: `contentKey` on `songChartSchema` AND the narrow `songCardChartSchema` (the narrow one is
        needed so grid SongCards can show the owned badge — md5 stays on the full chart only, to keep the card
        lean; `contentKey` alone covers ≥99%). `ChartLike` gained optional `md5?`/`contentKey?`.
      - Proxy: `utils/chart-content-key.ts` (`contentKeysByChart`, instrument keys from `ChartInstrument` not
        the denormalized facet) wired into BOTH projections (`project-songs.ts` search+detail, browse
        `song-card-data.ts`).
      - Scanner (`apps/desktop/src/main/scanner.ts`): `scanLibrary(folders) => {contentKeys, md5s}` via
        scan-chart + `chartFingerprint` (pairs noteCounts↔maxNps by `instrument|difficulty`, count>0 only).
      - Platform: `LibraryScanner.scan(folders) => InstalledLibrary`; desktop `library:scan` IPC +
        `window.fretwork.library` preload bridge + `desktopLibraryScanner` injected into `desktopPlatform`.
      - Client (`@fretwork/app`): `library/LibraryProvider.tsx` (`useInstalledLibrary`: scans
        `settings.libraryFolders` via `platform.libraryScanner`, holds the Sets, `isChartInstalled`/
        `isSongOwned`, `rescan`; gated on the capability → web is a no-op) mounted in FretworkApp's provider
        stack. `SongCardContainer` auto-derives `inLibrary` from the scan (zero per-page wiring → every grid
        lights up). `buildChartRows` takes an `isChartInstalled` predicate → per-row `installed`;
        `SongDetailPage` passes it. `ChartTable`/`ChartTableRow` gained `installed?` → a green done-tick badge
        (`song.installed`, en-GB only) in the row + stacked card.
    - **PO VISUAL TODO:** desktop `npm run dev` against the proxy → Settings add `/Users/jonn/Clone Hero/Songs`
      → owned badge on grid cards + the installed chart's row badge on song detail. Web should show NO badges.
    - **Follow-ups / at commit sweep:** stories + tests + the other 11 locales (`song.installed`); LibraryProvider
      unit test; a `SongCard`/`ChartTable` `installed` story. OPTIONAL: an owned badge on the song-detail HEADER
      (no natural slot today; the per-chart row badge covers the intent). Then Phases 6 (download) / 7 (locales) / 8.
  - **Phase 5b — fuzzy tail via `POST /v1/library/resolve` (BUILT + VALIDATED, UNCOMMITTED 2026-07-12).**
    The ~1% of local charts whose content differs from enchor's copy (all 16 in the PO's library are official
    Harmonix RB charts) now resolve by **trigram song-name match** server-side, so they too flag owned.
    - **Schema (SIGNED OFF):** new indexed `Chart.content_key` (text) — computed in JS at load time (loader,
      via `chartFingerprint`; SQL can't match the float rounding), so the projections read it instead of
      recomputing (fallback recompute if null). Applied by hand on the dev DB: `ALTER ADD COLUMN` +
      backfill 93,323 rows (from the fingerprint inputs) + `CREATE INDEX "idx_q9rMoLvU5pG"` (proteus's
      computed name = `idx_${ShaKit.S256("chart_content_key").slice(0,11)}`, so synchronize sees it as
      matching — verified: boot created no dupe). **synchronize still hangs adding cols on big tables** —
      hence the manual path (same as md5/facets).
    - **Endpoint:** `features/library/{queries/resolve-library,handlers/resolve-library-handler}` +
      `routes/v1/library/resolve.ts`. Body = `{ charts: [{ contentKey, name, artist }] }` (md5 dropped —
      md5 ⊆ contentKey, so redundant server-side; the client's inline md5 path is unaffected). Returns
      `{ ownedSongIds, ownedChartIds }`: exact `content_key = ANY(...)` (indexed) → chart+song ids; trigram
      `s.name % q.name` + artist tiebreak (one batched VALUES+LATERAL) for the exact-misses → song ids.
      Not cached (per-user body). **Live-verified**: full 1732-chart manifest → HTTP 200 in **172ms**,
      1746 owned charts / 1733 owned songs; a garbage entry matched nothing; the 16 tail all resolved.
    - **Client:** `LibraryProvider` now scans → inline sets (immediate) → POSTs the manifest →
      merges `ownedSongIds`/`ownedChartIds`. `isChartInstalled`/`isSongOwned` take an id too (server match).
      Scanner returns per-chart records (`ScannedLibraryChart {contentKey, md5, name, artist}`), not deduped
      sets. `SongCardContainer` passes the song id.
    - **NOTE — CLAUDE.md stale:** handlers use `ctx.db` (29 uses), NOT `ctx.proteus` (0). The "use
      ctx.proteus" convention in CLAUDE.md is outdated — fix the doc.
    - **At commit sweep:** resolve-library query test (exact + trigram + threshold), a loader content_key test.
  - **Phase 5c — desktop Library page (BUILT + VALIDATED, UNCOMMITTED 2026-07-12).** PO pivoted from a
    chart table to a **SONG GRID** (like browse): the Library is song-centric (matches the app + the
    future web version, where **subscriptions are songs** — desktop=installed, web/authed=subscribed, same
    view). Unmatched charts (no catalog song) live on a **separate `/library/unmatched` page**, reached
    from a counter shown only when there are any.
    - **Server:** `/v1/library/resolve` returns per-input `resolved[]` (`{songId, chartId|null}`, aligned;
      null=unmatched; chartId only for exact content matches) + the owned sets. NEW **`POST
/v1/library/songs`** (`{songIds,page,pageSize}` → `Paginated<BrowseSong>`, name-sorted) hydrates the
      owned songs as browse cards, reusing `loadSongCardData`. Live: 1500 ids → 25 pages in 112ms.
    - **Scanner/platform:** `ScannedLibraryChart` gained `charter`/`instruments`/`lengthSec`.
    - **Client:** `LibraryProvider` exposes `entries: LibraryEntry[]` + the `ownedSongIds` set.
      `LibraryPage` = `SongCard` grid over `useLibrarySongs([...ownedSongIds])` (server pagination,
      `SongCardContainer` with `inLibrary={false}` since all are owned) + an "N charts not in catalog →"
      button. `UnmatchedChartsPage` = the `ui/LibraryTable` over the `songId==null` entries (client
      pagination). Nav "Library" gated on `libraryScanner`. en-GB i18n.
    - **Live-verified:** full library → 1732/1732 resolved (1716 exact + 16 trigram, 0 unmatched) 179ms;
      `/library/songs` paginates correctly. 18 turbo tasks green.
    - **PO VISUAL TODO:** desktop `npm run dev` → **Library** nav → grid of your songs, click → detail; the
      "N not in catalog" button → the unmatched table. **Deferred:** table/grid sort+filter+search (grid is
      name-sorted); a global top-bar unmatched counter (PO floated it, like the downloads-manager pattern —
      v1 puts it on the Library header); mobile cards; LibraryTable/LibraryPage story+test + 11 locales —
      commit sweep.
    - **⭐ FUTURE (Phase 2 users/OIDC) — Library goes to WEB too, for SUBSCRIPTIONS.** PO (2026-07-12):
      "Library" isn't desktop-only long-term — on web (authed) it holds the user's **subscribed songs +
      setlists**. So it becomes a dual-purpose "your stuff" surface: **desktop = locally-installed charts**
      (today), **web/authed = subscriptions** (Phase 2), and desktop eventually shows both. **Gating will
      broaden** from the current `platform.libraryScanner`-only to `libraryScanner OR authenticated`
      (today's desktop-only gate is a v1 simplification — correct for now since no web subscriptions exist).
      Subscription plumbing already stubbed: `SubscribeButton`, `ChartTable.onSubscribe`, `Chart.popularity`
      (+1 on subscribe). When Phase 2 lands: add a subscribed-songs/setlists API + hook, and `LibraryPage`
      becomes a container that shows Installed (desktop) and/or Subscriptions (authed) sections/tabs.
  - **Phase 6a — chart download ENGINE (BUILT + VALIDATED, UNCOMMITTED 2026-07-12).** Core download +
    wiring (the manager UX = 6b, next). New dep **`parse-sng`** (PO-approved) for folder extraction.
    - **Main:** `main/downloader.ts` `downloadChart({url,destFolder,name,isSng})` — fetch the `.sng`,
      write a single file OR extract to a folder (`SngStream` + `generateSongIni`, like Bridge), temp
      path → atomic rename, dedupe on already-exists. `download:chart` IPC + `window.fretwork.download`
      preload + `desktopDownloadService` (maps coded IPC errors → `DownloadError`) injected into
      `desktopPlatform`.
    - **Platform:** `DownloadService.download(DownloadRequest)=>DownloadResult` + `DownloadError`
      (already-exists / no-folder / network). web `browserDownloadService` adapted (still unwired).
    - **Client:** `@fretwork/app` `DownloadProvider`/`useDownload` (resolves default folder + `isSng` +
      `chartFolderName` template → `downloadService`; snackbar feedback; **re-scans on success so the
      installed badge lights up**). Wired in `SongDetailPage`: `ChartTable.onDownload` (per chart) +
      `SongActions` header (pinned chart), gated on `download.available`. en-GB i18n (`download.*`).
    - **Live-verified (real enchor .sng):** folder-extract (song.ini generated) + `.sng` mode + dedupe
      reject + **the downloaded folder re-scans to the catalog's exact `contentKey`** (md5 differs — proves
      contentKey-primary matching). 19 turbo tasks green.
    - **⚠ `downloadVideos` NOT honored yet:** the proxy `downloadUrl` is always `_novideo` for video
      charts, so v1 downloads the no-video variant regardless of the setting. Full-video download = the
      Bridge-parity "video-background download" TODO (needs the proxy to expose the with-video URL).
    - **PO VISUAL TODO:** desktop → a song → Download on a chart row (or the header) → it lands in your
      default library folder + the row's installed badge appears on the auto-rescan.
    - Phase 6b — downloads-manager UX: **DONE** (see the "Downloads manager (Phase 6b)" section above).
  - **Phase 7 — locales in the desktop renderer (BUILT + verified for DEV/BUILD, UNCOMMITTED 2026-07-12).**
    The 11 non-bundled locales now reach the desktop renderer. `apps/desktop/scripts/sync-locales.mjs`
    copies `@fretwork/i18n/locales` → `src/renderer/public/locales` (predev/prebuild hooks, gitignored),
    so electron-vite serves them at `/locales` in dev and bundles them into `out/renderer/locales` in the
    build (the i18next http-backend fetches `/locales/{{lng}}/{{ns}}.json`, same as web). **Verified:** all
    12 locale dirs land in `out/renderer/locales` (de-DE present). Dev serving is standard Vite public/
    behaviour (identical to the working web setup). **PO VISUAL:** switch language in the desktop dev app →
    translated copy loads.
    - **⚠ PACKAGED still needs `app://` → folded into Phase 8.** In a packaged build the renderer loads via
      `file://`, where the absolute `/locales/…` fetch resolves to the FS root and `file://` fetch is
      blocked. The fix is the planned `app://` privileged protocol (serve the renderer + `/locales` from the
      bundle, `loadURL("app://…")` in prod, + CSP) — it's only testable when packaged, so it rides Phase 8.
    - **Next: Phase 8 — packaging** (electron-builder mac dmg/zip + the `app://` protocol so packaged
      locales/CSP work). Full-video download (the `downloadVideos` setting) is the remaining refinement
      (per-byte progress was dropped — PO doesn't want it).
  - **BACKLOG — manual song matcher (desktop).** ~1% of a library won't auto-match (not on enchor, or content
    differs). Surface those UNMATCHED installed charts as a list in the UI + let the PO manually pin each to a
    catalog song. Stored per-user (localStorage; syncs at Phase-2). Design the store shape (localPath →
    songId/chartId overrides) when built; the auto-matcher should consult these overrides first.

- **Code review / QA sweep DONE (2026-07-10).** 4 reviewer + a live smoke pass over the difficulty/pick/
  search-facet arc. Fixed (commits `c16fd5c`/`45d2544`): the **source-facet comma-CSV** corruption (now
  percent-encoded per id — latent, 0 comma-sources in the catalog), the hardcoded "Required" i18n label,
  a11y (`unmountOnExit` + `aria-controls` on the two Collapses), the settings-store non-array guard, a
  ChartTable defensive `highlighted`-strip, and test honesty (real reveal test; a non-vacuous
  hidden-never-pinned case; difficulty-averaging; resolve-source; dimension-difficulty count-param guard).
  Browse-difficulty server review: **clean, no defects**. **Deferred review suggestions (nits):** distinct
  a11y labels for nested vs outer drag handles (needs a `SortableList` label prop); move the
  `SuggestFieldContainer` name-cache off render-time ref-mutation into a `useEffect` (works today,
  idempotent); gate `useResolveSuggest` to only-missing ids; epsilon-compare the weighted score slot in
  `beats` (rounding split — very low risk); `badgeDifficulty` unions tiers across ALL instruments not just
  the user's (pre-existing, matches its doc — confirm intent); add InstrumentPreferences nested-drag +
  store stable-ref tests.

- **Opinionated browse: settings → browse/search** (big multi-phase feature on branch
  `spike/chart-preview`). Rule: **search stays pure** (settings never filter it — and no settings
  pre-seed either, removed 2026-07-10); **browse gets opinionated** (required instruments/authors filter
  what's shown).
  Design locked with the PO: within instruments = AND, required authors = **ANY**, across the two =
  AND; **same-chart** qualifying (ONE chart covers every required instrument AND its primary author ∈
  required set); **accurate filtered counts** + **filtered sort** on dimension lists.
  - ✅ **Phase 1** — `AuthorPref.required` (ANY) = top signal in `chartScore` (platform) + settings
    author "required" toggle + help text. (commit `a5f9f91`)
  - ✅ **Phase 2a — songs lists** — genre/album/author songs filter to the same-chart predicate
    (`buildRequiredSongFilter`); cached findPaginated fast-path when no requirement. (commit `0cb75b2`)
  - ✅ **Caching** — `useCache("1d","public")` on ALL browse/read routes (prod-only, no-op in dev), so
    the complex required-filter queries (which bypass proteus's repo cache) serve from the response
    cache. (commit `9ee1fbe`)
  - ✅ **Phase 2b — dimension lists + accurate counts** — DONE. genres/artists/albums + the
    genre-artists / genre-albums / artist-genres cross lists filter to the qualifying set with accurate
    recomputed counts + filtered sort via `runRequiredDimensionQuery` (raw JOIN+GROUP through
    `source.client()` — proteus qb can't do a computed-count ORDER BY / raw JOIN). Two queries run
    SEQUENTIALLY + `client.release()` (single PoolClient — concurrent `Promise.all` deadlocks). Cross
    lists pass a song-level `scope` (`s.genre_id` / `s.artist_id`); albums pass a dimension `scope`
    (`d.artist_id`) for `/artists/:id/albums`. Verified on the real DB: genres 76ms, artists 143ms,
    genre-artists (scoped) 28ms. Unit tests in `required-filter.test.ts`.
  - ✅ **Denormalisation (the fast path)** — `Chart.instrumentKeys` / `difficultyKeys` / `issueCodes`
    `text[]` (GIN) + `Chart.primaryAuthorId` (indexed), rebuilt at ingest by `refresh-chart-facets.ts`
    (hooked into workers.ts `loaded>0` + run-load + run-refresh). Browse predicate is now one indexed
    row test (`c.instrument_keys @> $req AND c.primary_author_id = ANY($auth)`); search's
    instruments/difficulties/issues filters use the same GIN arrays (`@>` all / `&&` any). Backfilled
    on the 93k-chart dev DB. **⚠️ proteus `synchronize` HANGS adding columns on a large DB** (>10min,
    no progress) — had to add the columns via manual `ALTER TABLE … ADD COLUMN` + `CREATE INDEX … USING
gin` (13s total). Flag to the lindorm maintainer; see findings log.
  - ✅ **Phase 3 — client wiring** — DONE. `useRequiredParams()` derives `{requiredInstruments,
requiredAuthors}` from settings; the browse pages (genres/artists/albums + genre/artist/album
    detail sub-lists) pass them through the api-client hooks (`browseQuery`/`requiredQuery` →
    snake_case CSV query params, verified on the wire). ~~Search pre-seeds the instrument + difficulty
    facets from required settings on a fresh visit~~ — **pre-seed REMOVED 2026-07-10** (it fought the
    global-bar / multi-entity model; see the "Search page restructure" note). Search opens clean/pure;
    browse remains the settings-aware surface.
- ✅ **PROTECT ENRICHMENT FROM INGEST OVERWRITE** — DONE. Audited `workers/enrich/*`: the only enriched
  field the chart-load upsert could clobber is `Song.artUrl` (album cover propagated onto every
  song); marked `@ReadOnly("upsert")` so a re-load fills new songs on INSERT but never overwrites the
  enriched cover on conflict. `Album.artUrl` + `Artist.artistImageUrl` are already safe
  (`findOneOrSave`, never re-written); `SongLink` is its own entity (untouched by the chart upsert).

- **Static CDN `/cdn/*`** — ✅ route built + verified: `routes/cdn.ts` = `useStatic({ root:
resolve(config.cdn.rootDir), maxAge: "7d", visibility: "public" })`. Root is **configured**
  (`config.cdn.rootDir`, default `assets/cdn`, env `CDN__ROOT_DIR`); `resolve()` handles relative
  (→ cwd/apps/proxy) or absolute. Verified: default serves `apps/proxy/assets/cdn/`, and an absolute
  `CDN__ROOT_DIR=/tmp/…` serves straight from that path → the container volume-mount case works.
  **Remaining:**
  - [ ] **Prod storage** — either mount a volume + `CDN__ROOT_DIR=/data/cdn` (preferred), or commit
        images under `apps/proxy/assets/cdn/` and ensure that dir lands in the Docker runtime image.
  - ✅ **Setlist covers wired** — 25 game covers self-hosted (`games.json` → `/cdn/setlists/<slug>`,
    `cdnUrl()` + `config.cdn.baseUrl` build the URL at ingest; custom leaves honour covers too). GH
    Live + RB Blitz now have proper covers too; community leaves still collage. Rock Band Rivals was
    folded into the RB4 parent as its `dlc`→"Store" child (no standalone leaf). Set `CDN__BASE_URL`
    in prod.
  - Note: tsx-watch misses newly-_created_ route files — **restart the proxy dev server** to get
    `/cdn` on your running instance.
- [x] **Download wired in Electron** — DONE (Phase 6a, 2026-07-12; see the electron section). `onDownload`
      is wired on the desktop `ChartTable` + `SongActions` header (gated on `download.available`). — [ ]
      **Subscribe** still pending: wire `onSubscribe` (+ the song-detail header song-level action on the
      pinned chart) once Phase-2 users/subscription land.

## ✅ DONE — Fortnite Festival split into two standalone workers

Decoupled from the enchor ingest (`loaded > 0` gate) into `festival/festival-workers.ts`, gated by
`config.festival.{catalog,daily}.{enabled,interval}` (env `FESTIVAL__CATALOG__*` / `FESTIVAL__DAILY__*`;
ON in production.yml, OFF in dev/test). Feed URLs still in `ingest-config.ts`.

- **catalog** (`fortnite-festival`, ~6h): append-only — matches the full Festival catalog, inserts
  new matches, never deletes (community charts appearing for old songs get picked up over time).
- **daily** (`fortnite-festival-daily`, ~1h): diff-then-rebuild — `membershipsDiffer` compares the
  matched rotation set to what's stored; rebuilds only on a real change (add or remove), zero writes
  otherwise. Memberships ARE the state (no stored "last rotation" date).
- `buildSetlists` clean-slate now scoped to `category_id <> festival`, so the ingest worker never
  wipes festival. Verified live: festival survives buildSetlists (250 + 26), catalog `added:0`, daily
  `changed:false` on the unchanged capture. **Needs `WORKER__ENABLED=true` + the two `FESTIVAL__*`
  enables to actually run.**

## Enrichment: Odesli keyless is unusable for bulk (finding, 2026-07-08)

- Ran overnight; **Odesli 429'd continuously** even paced (8/min), tripping the 15min→6hr backoff
  and enriching ~nothing. Keyless ceiling behaves like a volume cap, not a simple rate — slower
  pacing won't rescue it. `SPACING.odesli` reverted to 10s + commented. **Real fix = an API key**
  (`ENRICHMENT__ODESLI__API_KEY`, free from developers@song.link). Left disabled keyless. Deezer +
  Apple at 80% pacing ran fine overnight.

## Direct provider clients to replace Odesli's role (Odesli kept, disabled)

Decisions made 2026-07-08 (grounded in live API checks):

- ✅ **Napster DROPPED** — the service shut down (~Jan 2026, pivoted to AI); a Napster link is dead.
  Removed from `DISPLAY_PROVIDERS` + `ODESLI_PROVIDERS`; 72 dead `napster` `SongLink` rows deleted.
- ❌ **SoundCloud skipped** — its API needs a paid/Artist-Pro-gated app registration. Stays an
  Odesli-sourced (link-only) provider for now.
- ⏸ **Tidal direct client — PAUSED (blocked externally).** Our app can't self-enable the
  client-credentials grant; TIDAL has to grant that permission. Parked at the bottom of this file
  until they do. So `tidal` stays an Odesli-sourced provider for now.
- **Odesli KEPT** (disabled): now `tidal`/`spotify`/`youtube`/`soundcloud`; re-enable when its rate
  limit calms (a month or two) — it's the widest long-tail net.

## ✅ DONE — React types & context conventions (user feedback)

All children-taking components now use `FC<PropsWithChildren>` (Api/Query/Player-container/Combine
providers, `ApiClientProvider`, `Shell`, `AppTheme`, `AppShell`/`BrowseRow`/`SongGrid`,
`PlayerProvider`). `ReactNode` kept only for real value props (action/sidebarFooter/icon).
`PlayerProvider` already followed the tripadmin state pattern; `ApiClientProvider` is a pure DI
context (null default + throwing hook). Convention documented in CLAUDE.md ("React types & context
conventions").

## ✅ DONE — Tidy web/src structure (hooks folder + share into packages)

- Global client utils lifted to **`packages/core`** (Electron-reusable): `sort`, `letter`,
  `group-sections` (core gained a `@fretwork/contract` dep for `sort`; resolves via workspace symlink,
  no lock change — like the `@lindorm` file: manifests).
- Web **hooks → `apps/web/src/hooks/`**: `use-settings`, `use-song-card-chart`, `useBrowseControls`,
  `useSearchControls`, `nav`. Web **utils → `apps/web/src/utils/`**: `search-url`, `chart-rows`
  (+ test). `web/src` top-level is now just `App`/`config`/`main`/`vite-env`.
- **Still web-local (ui-coupled, lift when desktop lands):** `chart-rows` + `use-song-card-chart`
  produce `@fretwork/ui` view-model types, so they can't sit in `core`/`platform` (no ui dep). When
  desktop arrives, extract to a shared ui-consuming package. The pure pick logic already lives in
  `platform`.

## ✅ DONE — Proxy test structure (co-location + **fixtures**)

- `src/test/browse-routes.test.ts` (one monolith over ~7 routes) **split into co-located per-route
  files** next to each route: `routes/v1/{genres,artists,albums}/index.test.ts`,
  `routes/v1/{albums/[albumId],artists/[artistId],genres/[genreId]}/index.test.ts`,
  `routes/v1/artists/[artistId]/albums.test.ts`. Same 13 cases, now 7 files. `src/test/` removed.
- `createTestPylon` → **`src/__fixtures__/create-test-pylon.ts`** (routes path unchanged — same depth
  under `src`). Convention added to CLAUDE.md.
- [ ] **FLAG (not done — needs your call):** the in-memory `paginate` helper in `createTestPylon`
      reimplements proteus pagination. You (lindorm maintainer) suggested `@lindorm/proteus` should
      provide a paginating mock `findPaginated` so the harness doesn't hand-roll it. Per the @lindorm
      STOP/flag rule I've NOT touched proteus — decide upstream, then the fixture drops its `paginate`.

## ✅ DONE — Route folder structure: `[param].ts` → `[param]/index.ts`

Collapsed all 4 (`albums`/`authors`/`genres`/`setlists`); `artists`/`songs` were already correct.
Route-scan test confirms mounts unchanged (`[param]/index.ts` = `/v1/…/:param`).

## ✅ DONE — Feature utils → `features/<feature>/utils/`

_(kept below for the audit-other-features note.)_

- [x] Cross-handler utils sit loose at the top of a feature folder — moved them under
      `features/<feature>/utils/`. `features/browse/` is the offender: `build-order`, `escape-like`,
      `name-filter`, `setlist-cover-tiles`, `setlist-series`, `song-card-data` (+ their tests) →
      `features/browse/utils/`. Audit every feature; `search`/`stats` already group by kind
      (handlers/queries/schemas). Update CLAUDE.md's feature-folder convention to name `utils/`.

## ✅ DONE — Handlers use `ctx.proteus.<method>` directly

Dropped `const proteus = ctx.proteus` in all 24 handlers → `ctx.proteus.…` inline (TS narrows
`ctx.proteus` non-null across the awaits after the `if (!ctx.proteus) throw` guard — verified). Swept
the whole tree: proteus was the only aliased capability (no `ctx.logger`/`aegis`/`amphora` aliases).
Rule added to CLAUDE.md.

## Search page restructure (raised mid-commit-sweep; UI polish)

- [x] **`SearchPage` layout + search architecture — DONE (2026-07-09, uncommitted).** Shared
      `SearchLayout` shell; search reworked into `POST /v1/search/{songs,artists,albums,genres,setlists}`
      (one endpoint + `useSearch*` hook per entity, all POST bodies, pure); global search bar
      (`GlobalSearchContainer` in `AppShell.search` — desktop top bar + mobile expand) is the one query
      input, writes `?q`; multi-entity Search page fans out to the 5 hooks (bare query) / songs-only
      when filtered; browse simplified to prefix + sort (opinionated required filter kept). See CLAUDE.md
      "Search & relevance" + the 2026-07-09 worklog. **Follow-ups:** (a) the setlist search route needs a
      **proxy restart** (tsx-watch misses new route files); (b) **live browser verification** of the
      global-bar URL sync / mobile expand / multi-entity render; (c) **remove the now-dead `hasQuery`
      text-search branch** from the browse handlers (artists/genres/albums) + their `search` schema param
      (no client sends `?search` to browse anymore).
- [x] **Collapse the advanced-search knobs by default — DONE (2026-07-09, uncommitted).** New
      presentational `AdvancedFilters` (packages/ui): "Advanced" header bar + `Collapse`, collapsed by
      default; `SearchPage` passes `defaultOpen={s.hasFilters}` so a deep-linked filtered URL opens
      expanded. i18n `search.advanced` ×12.
- [x] **Per-section pagination in multi-entity search — DONE (2026-07-09, uncommitted).** New
      presentational `SectionPager` (packages/ui): compact ‹ n / N › arrows, renders nothing at a single
      page, i18n `pagination.prev`/`next` ×12. The four dimension hooks + `useSearchSongs` take a `page`
      (queryKey + POST body); `SearchPage` holds per-section page state (reset on query change), drops a
      `SectionPager` into each `BrowseRow` header action. Plus: `SEARCH_CACHE` (staleTime 5m / gcTime 30m)
      on all five search hooks so revisiting a paged section is a cache hit with no refetch.
- [x] **Settings pre-seed of `/search` — REMOVED (2026-07-10).** `useSearchPreseed` + the one-shot
      effect in `useSearchControls` are gone. Under the global-bar / multi-entity model the pre-seed
      backfired (writing `?inst`/`?diff` on a fresh visit forced `hasFilters` → songs-only + opened the
      advanced panel, defeating "bare query → all things" + "collapsed on first search"). Search is now
      pure end-to-end; browse stays the opinionated (settings-aware) surface.
- ~~**Search history.**~~ **TABLED to ~v3 (PO call, 2026-07-10)** — not needed for now.
- [x] **Issues filter → "No errors/warnings/info" exclusions — ALREADY DONE (verified 2026-07-10).**
      Contract `excludeSeverities` (`search-request.ts`); server SQL (`chart-fragment.ts`): all three
      severities → `issue_count = 0`, a subset → `NOT (issue_codes && [that severity's codes])`, tested
      in `chart-fragment.test.ts`; client `hideProblems` `FilterSelect` lists the three severities as
      exclude options (no per-code dropdown remains). The migration this item asked for is complete.

- [x] **Difficulty is a PER-INSTRUMENT required/preferred dimension (DONE 2026-07-10, uncommitted).**
      Superseded the short-lived flat `Settings.difficulties` (commit `99f22d9`): difficulty now lives
      UNDER each instrument — `InstrumentPref` gained `difficulties: DifficultyPref[]` (ordered,
      per-tier required). Because a chart's guitar and drums chart different tiers, difficulty is a child
      of the instrument, not a global list. - **Phase A — client (model + pick + UI).** Settings UI = the nested `InstrumentPreferences`
      (`packages/ui`, i18n'd, expand a row to edit its tiers; add-chip → `SortableList` + Required +
      remove, drag-reorder both levels). Pick candidacy (`satisfiesRequired`) is per-instrument: every
      required instrument charts it AND every tier IT marks required (both ANDs); a required tier only
      bites on a required instrument. Preferred tiers weigh the ranking per-instrument. Store coerces
      old instruments to `difficulties: []`; the flat list / legacy `preferredDifficulty` drop. - **Phase B — browse (server).** New denormalized `Chart.instrumentDifficultyKeys` GIN column =
      `<instrument>:<tier>` pairs (built by `refresh-chart-facets`; **manually ALTER'd + indexed +
      backfilled** on the 93k dev DB per the synchronize-hang gotcha, index name computed to match
      proteus's `idx_<sha256(...).base64url[:11]>`). `buildRequiredSongFilter`/`runRequiredDimensionQuery`
      gained an `instrument_difficulty_keys @> [pairs]` same-chart test (threaded through the 10 browse
      schemas + 9 handlers + `list-params`). Client sends the pairs via `useRequiredParams` →
      `requiredDifficulties` CSV param. **Live-verified**: artists guitar 19326 → +guitar:expert 19308
      → +guitar:easy AND guitar:expert 7440 → +nonexistent 0. Tests: pick per-instrument, the pairs
      SQL fragment, browse-params CSV/key.
      **Note:** required AUTHOR is still the soft slot-1 signal in the pick — its hard-filter (Tier 0
      below) lands with the weighted rework, not here.
- [x] **`pick-best-chart`: weighted-sum rework — DONE (2026-07-10, uncommitted).** Replaced the 10-slot
      lexicographic tuple with the three-tier model. **Tier 0 (hard filter, `satisfiesRequired`)** now
      also hard-filters **required author** (primary ∈ required authors, ANY) — reversing the old
      "required author never hard-filters" call (a song with no required-author chart → null); required
      instruments + per-instrument tiers were already there. **Tier 1 (weighted sub-score,
      `chartScore`)** = each PREFERRED term normalised 0..1 × the `WEIGHTS` constant: coverage **3**,
      author-rank 2, difficulty 1.5, official-credited 1, official 0.5, instrument-count 0.25 (÷8 cap) —
      returned as `[weighted, -errors, -warnings, -info]`. **Tier 2** = strict cleanliness tiebreak
      (kept out of the weighted sum so huge issue counts can't dominate). All existing pick orderings
      held; added tests for the required-author filter + coverage-beats-a-small-author-gap.
- [x] **Browse "Show all" toggle — DONE (2026-07-10, uncommitted).** A **global** setting
      `Settings.showAllInBrowse` (per the PO — a `Switch` like the required toggles, in a new Settings
      "Browsing" section where the user has context; it'll hold future toggles too). `useRequiredParams`
      returns empty when it's on, so EVERY browse list (top-level + detail sub-lists) shows everything;
      song-detail chart filtering is untouched (the pick reads settings directly, not `useRequiredParams`
      — the hidden-charts bar will reveal those). i18n `settings.browsing.{title,showAll,showAllHelp}`
      ×12. (Superseded the first cut — a per-page URL `?all` checkbox in the sort row.)
- [x] **Hidden charts collapsible on song detail — DONE (2026-07-10, uncommitted).** `buildChartRows`
      now returns `{ rows, hidden }` (candidates vs the charts the required filter drops, same mapping;
      hidden never pinned). `ChartTable` gained a `hidden?` prop → a collapsible **"N hidden charts"**
      bar below the table (works in both the table + phone-stacked layouts), expandable to show them.
      SongDetailPage wires `rows`/`hidden`; the `(shown / total)` heading stays. i18n
      `song.hiddenCharts` plural ×12. Tests: the split (chart-rows) + the bar toggle (ChartTable).

## ✅ DONE — Full i18n sweep (2026-07-08)

Swept all hardcoded frontend copy into `@fretwork/i18n` (commit `44ad0df`): 21 new keys × 12 locales
(nav/song/settings/a11y), inline English `defaultValue` fallbacks dropped, 4 hardcoded aria-labels
(open-nav, clear-filter, breadcrumb, drag-reorder) moved to `a11y.*`. Scans confirm zero remaining
hardcoded aria-label/placeholder/title/text-prop/JSX-text literals (only brand `"Apple Music"` +
3 dynamic-key fallbacks stay). **Architecture change:** the fallback locale (`en-GB`) is now BUNDLED
in-memory (`partialBundledLanguages` + `resources`) so the source language is always synchronous — no
raw-key flash before http-backend loads, and `t()` works with no server in tests. That's what lets
components use bare `t("key")` (no `defaultValue`). Other 11 locales still http-backend-loaded. All
12 in sync at 180 keys. Non-English translations of the 21 new keys are best-effort (machine-quality,
help sentences flagged) — a native-speaker review pass is the only follow-up.

## Known gaps / optional

- [x] **Live browser verification — OBSOLETE/DONE (verified 2026-07-13).** Superseded: the PO has since
      driven the client end-to-end repeatedly (browse/search/detail/player, downloads + bulk download,
      installed-matching, the packaged desktop app). Nothing left to eyeball from that old change.
- [x] **/songs/:id completeness** — DONE (commit `5398a17`). `setlists` now filled from SetlistSong
      (id + role, detail-only; search stays `[]`). `versions` dropped from the contract — enchor
      exposes no re-upload history and ingest overwrites a chart in place, so it could only ever be
      `[]`; `chartHash` documented as the content-version marker for the future "update available"
      check (client stores it at download, compares to current).
- [x] **Search array leanness** — DONE (commit `c1fff20`). Search results now carry the narrow
      `songCardChartSchema` (like browse); the fat `SongChart` + full download surface stay on
      `GET /v1/songs/:id` (its own `songDetailSchema`). `projectSongs` gained a `"search" | "detail"`
      mode. Verified on the loaded DB (search chart = `{instruments,authors,official,issues}` only).
- [x] **Dead search integration test — DELETED (2026-07-10).** `search-songs.integration.test.ts`
      (opt-in `DB_TESTS=1`) had drifted from the schema (raw `searchSongs` calls → `req.sort` undefined;
      `sort: {field,dir}` single-object inputs the schema no longer accepts; an `album` sort field not in
      `SORT_FIELDS`). Opt-in + never-run in CI + the pieces are covered by unit tests (chart-fragment,
      relevance-order, the dimension handlers) — so removed as dead weight rather than re-hydrated. A
      fresh real-DB integration test can be written against the current schema if we want that coverage.

- [x] **Cache search — ALREADY DONE (verified 2026-07-10).** All five `POST /v1/search/*` routes carry
      `useCache("60s", "public")` (browse-style, prod-only, body-keyed) — songs + the four dimension
      endpoints. Search is cached; nothing to add. (Open question if wanted: bump the 60s TTL — search is
      a pure function of query+catalog, which only changes on ingest, so a longer TTL like browse's `1d`
      is defensible; left at the conservative 60s.)
- [x] **Responsive / mobile-ready audit** — DONE. Swept every component + page; all mobile-ready.
      Principle (per the PO): components **reflow to multiple rows when space requires** (fluid
      `flexWrap`, not viewport breakpoints where a wrap suffices). Findings: - **ChartTable** (the wide-table offender): below `sm` → a stacked card per chart (icons wrap,
      fields stack, difficulty + problems on a footer row, pinned accent kept); at `sm`+ → the table
      in a `TableContainer` so a wide row scrolls the table, not the page. The chart card itself
      reflows. Covered by unit tests (forced media query). - **SongCard**: the instrument-icons + difficulty row was `nowrap` + `overflow:hidden` (clipped);
      now `flexWrap:wrap` so it spills to a second line when the card is narrow. Dropped the old
      "never wraps so all cards are equal height" rule (the PO wants multi-row over clipping; grid
      rows just grow to fit). - Already fine: grid (`SONG_CARD_COLUMNS` xs:1/md:2/lg:3), `DetailHeader` (stacks `xs:column`),
      `ListenSection`/`SortButtons`/`PaginationBar`/search filters (`flexWrap`), `LetterBar`
      (rail↔dropdown), `MiniPlayer` (`width:{xs:calc(100vw-32px)}`), `EmbedPlayer` (`width:100%`),
      `minWidth:0` flex hygiene throughout. - Check breakpoints via Storybook's viewport toolbar (no per-viewport stories).

## Tests → in-memory drivers (once proteus is trusted)

- [ ] **Switch the test suite off Postgres/Redis onto the `@lindorm` in-memory drivers.** Once we have
      more confidence in proteus, tests won't need composed pg/redis — so `docker:up` stops being a
      test prerequisite. Heads-up from the PO (2026-07-08); do it when proteus confidence is there.

(Longer-horizon backlog — multi-country enrichment, "play this next", users/OIDC IdP — lives in CLAUDE.md.)

## Soundtracks — curated admin collections (future; needs auth)

- [ ] **A "soundtrack" = an admin-curated, ordered collection of catalog songs** (e.g. "Guardians of
      the Galaxy: Awesome Mix Vol. 1"). Create a soundtrack, add songs to it; browse soundtracks +
      see their songs, so a user can go "I loved this soundtrack — let me grab those charts."
      **Admin-only authoring → gated on user login (Phase 2 OIDC IdP)**, so this rides that. But the
      READ side (browse soundtracks + their songs) should be public + wired into the UI now-ish. - Shape: very close to the existing **Setlist** concept (a named collection of songs with cover
      art + membership), but _hand-curated by an admin_ rather than derived from enchor packs — so it
      likely reuses `Setlist`/`SetlistSong` (a new category/role for "soundtrack") + the setlist
      browse/detail UI, OR a parallel entity if the curation model diverges. Decide when picked up. - Needs: authoring endpoints (create/rename/reorder/add-remove songs) behind admin auth; the
      song-picker can reuse the **/suggest** typeahead; public browse/detail like setlists.

---

## ⏸ PAUSED — Tidal direct client (waiting on TIDAL to grant client-credentials)

Blocked externally; revisit if/when TIDAL enables the grant for our app. Live-tested `POST
https://auth.tidal.com/v1/oauth2/token` (HTTP Basic `client_id:secret`, `grant_type=client_credentials`)
with the creds in `.env` (`ENRICHMENT__TIDAL__CLIENT_ID/CLIENT_SECRET`): the client is recognised but
the response is `unauthorized_client` — _"Grant type client_credentials is not allowed for this client"_
(sub_status 1002). We **cannot self-enable** the grant (scopes don't help — different axis); TIDAL must
grant catalog/client-credentials permission on the app.

**When unblocked, build in one pass** (mirrors the Deezer/Apple client pattern):

1. `createTidalClient({ rawDir, offline, logger, clientId, clientSecret })` — client-credentials token
   fetch + cache/refresh (respect `expires_in`), file-capture middleware, `fromCache()`.
2. First verify the **live search response shape** with a real token, then implement search-by-artist+name
   against `openapi.tidal.com/v2` (`searchResults` / JSON:API) → track id + share URL.
3. `enrichment.tidal.{ enabled, interval, batchSize, clientId, clientSecret }` config (OFF by default,
   ON in production.yml once creds exist) + a gated worker in `buildEnrichWorkers`, `SPACING.tidal`.
4. Tidal embed in `utils/embed-url.ts` (`embed.tidal.com`); write `SongLink(provider="tidal", country="US")`.
5. Remove `tidal` from `ODESLI_PROVIDERS` (avoid dupes) once the direct client is live.
