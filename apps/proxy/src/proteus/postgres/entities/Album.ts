import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  Nullable,
  OneToMany,
  PrimaryKeyField,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { Artist } from "./Artist.js";
import { BaseEntity } from "./BaseEntity.js";
import { Song } from "./Song.js";

/** An album, scoped to its Artist (compilations live under "Various Artists"). */
@Entity()
@Unique<typeof Album>(["artistId", "normalizedName"], { name: "uq_album_artist_name" })
export class Album extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "alb" })
  id!: string;

  // Trigram GIN index powers relevance browse (exact/prefix/contains/fuzzy); auto-enables pg_trgm.
  @Index({ using: "gin", opclass: "gin_trgm_ops" })
  @Field("string")
  name!: string;

  /** Folded name, for matching/dedupe within the artist. */
  @Index()
  @Field("string")
  normalizedName!: string;

  @ManyToOne(() => Artist, "albums")
  artist!: Artist;

  @RelationId<Album>("artist")
  @Field("string")
  artistId!: string;

  /** Representative art / year for album cards (derived from member songs). */
  @Nullable()
  @Field("url")
  artUrl!: string | null;

  @Nullable()
  @Field("string")
  year!: string | null;

  @OneToMany(() => Song, "album")
  songs!: Song[];

  // Denormalized, refreshed post-load (see ingest/refresh-counts).
  // Indexed: the default sort for the albums browse list.
  @Index()
  @Default(0)
  @Field("integer")
  songCount!: number;

  /** Popularity: rolled up from song subscriptions on this album (wired with the user feature).
   *  Indexed for sort; 0 until then. */
  @Index()
  @Default(0)
  @Field("integer")
  popularity!: number;
}
