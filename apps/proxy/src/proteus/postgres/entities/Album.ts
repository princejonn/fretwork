import {
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  Nullable,
  OneToMany,
  PrimaryKeyField,
  RelationCount,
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
  @Field("string")
  albumArtMd5!: string | null;

  @Nullable()
  @Field("string")
  year!: string | null;

  @OneToMany(() => Song, "album")
  songs!: Song[];

  @RelationCount<Album>("songs")
  @Field("integer")
  songCount!: number;
}
