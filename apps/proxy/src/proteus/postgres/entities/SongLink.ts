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
 * An external music-service link for a song — one row per (song, provider), written by the
 * enrichment workers (Deezer + Apple directly; Tidal/Spotify/YouTube/Napster/SoundCloud via the
 * Odesli aggregator). A `no_match`/`error` row still exists so each worker knows it already tried
 * this song (its staleness cursor); only `status === "matched"` rows carry a `url` the client shows.
 * The Odesli worker also writes a sentinel `provider === "odesli"` row (url null) as its per-song
 * cursor — filtered out of the API by the DTO's DISPLAY_PROVIDERS whitelist. Normalized one-to-many
 * so new providers are just new `provider` values — no schema change.
 */
@Entity()
@Unique<typeof SongLink>(["songId", "provider"], { name: "uq_songlink_song_provider" })
export class SongLink extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "sln" })
  id!: string;

  @ManyToOne(() => Song, "links")
  song!: Song;

  @Index()
  @RelationId<SongLink>("song")
  @Field("string")
  songId!: string;

  /** "deezer" | "appleMusic" | "itunes" (future: "youtube", …). */
  @Index()
  @Field("string")
  provider!: string;

  /** The link — null on a no_match. */
  @Nullable()
  @Field("url")
  url!: string | null;

  /** Provider's track/entity id (for re-lookup, e.g. a fresh Deezer preview). */
  @Nullable()
  @Field("string")
  externalId!: string | null;

  /** Storable preview clip (Apple m4a). Deezer previews are signed/expiring, so they're resolved
   *  fresh from `externalId` at read time, not stored here. */
  @Nullable()
  @Field("url")
  previewUrl!: string | null;

  /** Storefront/market this link resolves for. Defaults to "US" (the only storefront we currently
   *  query — see apple/odesli clients). Becomes dynamic per-user country later; serving resolves the
   *  caller's country → this → the "US" default (see the multi-country backlog item). */
  @Default("US")
  @Field("string")
  country!: string;

  /** "matched" | "no_match" | "error". */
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
