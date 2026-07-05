import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  Nullable,
  OneToMany,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { Album } from "./Album.js";
import { BaseEntity } from "./BaseEntity.js";
import { Song } from "./Song.js";

@Entity()
export class Artist extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "art" })
  id!: string;

  /** Canonical primary-artist display name (e.g. "Eminem"). */
  @Field("string")
  name!: string;

  /** Folded primary name, for matching/dedupe (see @fretwork/core fold). */
  @Unique()
  @Field("string")
  normalizedName!: string;

  @OneToMany(() => Song, "artist")
  songs!: Song[];

  // Denormalized counts, refreshed by a post-load step (see ingest/refresh-counts).
  // The catalog is read-only between loads, so these stay accurate and are directly
  // sortable — unlike @RelationCount, which is recomputed per read and not orderable.
  // Indexed: the default sort for the artists browse list.
  @Index()
  @Default(0)
  @Field("integer")
  songCount!: number;

  @OneToMany(() => Album, "artist")
  albums!: Album[];

  @Index()
  @Default(0)
  @Field("integer")
  albumCount!: number;

  /** Popularity: +1 per song subscription by this artist, −1 on unsubscribe (wired with the user
   *  feature). Indexed for sort/prioritisation; 0 until then. */
  @Index()
  @Default(0)
  @Field("integer")
  popularity!: number;

  /** Representative art (latest-by-year album's md5), denormalized post-load for cards. */
  @Nullable()
  @Field("string")
  albumArtMd5!: string | null;

  /** Real artist photo from the enrichment worker (Deezer `picture_xl`); null if no match. */
  @Nullable()
  @Field("string")
  artistImageUrl!: string | null;

  /** Enrichment cursor (single-provider, so entity-level): last attempt + attempt count. */
  @Nullable()
  @Field("timestamp")
  enrichedAt!: Date | null;

  @Default(0)
  @Field("integer")
  enrichAttempts!: number;
}
