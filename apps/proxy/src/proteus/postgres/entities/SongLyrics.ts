import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  Nullable,
  PrimaryKeyField,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Song } from "./Song.js";

/**
 * LRCLIB lyrics for a song — one row per song, written by the lyrics enrichment worker.
 *
 * Lyrics are a property of the SONG, not the chart: every chart of a song shares the same words, and
 * LRCLIB itself matches on artist + title + duration (song identity). Storing per-chart would
 * duplicate the same multi-KB blob once per chart and make the worker re-ask LRCLIB the same question
 * for each one.
 *
 * Mirrors `SongLink`'s cursor design: a `no_match`/`error` row still exists so the worker knows it
 * already tried this song. Only `status === "matched"` rows carry lyrics. `@Unique(["songId"])` makes
 * this effectively one-to-one (rather than `@OneToOne`, so `repo.upsert({ conflictOn: ["songId"] })`
 * works exactly as it does for SongLink).
 *
 * ⚠ The synced timestamps are relative to the COMMERCIAL recording. A chart's audio may be a
 * different master/cover or have a different intro, so the per-chart alignment nudge belongs at
 * injection time on the client — never baked in here.
 */
@Entity()
export class SongLyrics extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "sly" })
  id!: string;

  @ManyToOne(() => Song, "lyrics")
  song!: Song;

  @Unique()
  @Index()
  @RelationId<SongLyrics>("song")
  @Field("string")
  songId!: string;

  /** LRCLIB's record id — re-fetch a fresh copy via `/api/get/:id`. Null on a miss. */
  @Nullable()
  @Field("integer")
  lrclibId!: number | null;

  /** LRC with `[mm:ss.xx]` timestamps — the thing that makes lyrics scroll in-game. */
  @Nullable()
  @Field("text")
  syncedLyrics!: string | null;

  /** Unsynced fallback: a match may have plain lyrics but no synced ones. */
  @Nullable()
  @Field("text")
  plainLyrics!: string | null;

  /** LRCLIB flags known-instrumental tracks — never inject these. */
  @Default(false)
  @Field("boolean")
  instrumental!: boolean;

  /** Track length (seconds) LRCLIB matched on — lets us re-check a match against a chart's length. */
  @Nullable()
  @Field("integer")
  duration!: number | null;

  // What LRCLIB actually returned, kept so a bad match is auditable (and so we can measure match
  // quality) without re-querying.
  @Nullable()
  @Field("string")
  matchedArtist!: string | null;

  @Nullable()
  @Field("string")
  matchedTitle!: string | null;

  /** Which LRCLIB path produced the row: "get" (exact artist+title+duration) or "search" (fuzzy
   *  fallback). Splits the coverage numbers by how confident the match is. Null on a miss. */
  @Nullable()
  @Field("string")
  source!: string | null;

  /** "matched" | "no_match" | "error". */
  @Index()
  @Field("string")
  status!: string;

  /** Attempt count, for error backoff. */
  @Default(0)
  @Field("integer")
  attempts!: number;

  /** Last attempt time — drives the worker's staleness/TTL cursor. */
  @Field("timestamp")
  enrichedAt!: Date;
}
