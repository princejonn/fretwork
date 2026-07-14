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
  ReadOnly,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { Album } from "./Album.js";
import { Artist } from "./Artist.js";
import { BaseEntity } from "./BaseEntity.js";
import { Chart } from "./Chart.js";
import { Genre } from "./Genre.js";
import { SetlistSong } from "./SetlistSong.js";
import { SongLink } from "./SongLink.js";
import { SongLyrics } from "./SongLyrics.js";

@Entity()
export class Song extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "sng" })
  id!: string;

  /** Folded artist|name grouping identity (see @fretwork/core songKey). */
  @Unique()
  @Field("string")
  songKey!: string;

  // Canonical display identity — resolved per field by a deterministic rule (docs/21 §3c).
  // Trigram GIN index powers relevance search (exact/prefix/contains/fuzzy); auto-enables pg_trgm.
  @Index({ using: "gin", opclass: "gin_trgm_ops" })
  @Field("string")
  name!: string;

  /** Full artist credit for display, e.g. "Eminem feat. Rihanna". */
  @Index({ using: "gin", opclass: "gin_trgm_ops" })
  @Field("string")
  artistCredit!: string;

  /** Primary artist (the dimension) — a feature track files under its primary. */
  @ManyToOne(() => Artist, "songs")
  artist!: Artist;

  @Index()
  @RelationId<Song>("artist")
  @Field("string")
  artistId!: string;

  /** Album, scoped to the artist; null when the song has no real album. */
  @ManyToOne(() => Album, "songs")
  album!: Album | null;

  @Nullable()
  @Index()
  @RelationId<Song>("album")
  @Field("string")
  albumId!: string | null;

  @Nullable()
  @Field("string")
  year!: string | null;

  /** Numeric year (4-digit only, else null). Indexed: sortable/filterable without
   *  the lexicographic misorder a free-text `year` sort would give. */
  @Nullable()
  @Index()
  @Field("integer")
  yearNum!: number | null;

  // Enrichment OWNS this: enrich/workers.ts propagates the album cover (Deezer/Apple) onto every song
  // of the album. Song is upserted on every re-load, so mark it readonly-on-upsert — new songs get
  // the enchor art on INSERT, but a re-load never overwrites the enriched cover back to enchor.
  // (Album/Artist art are safe already — they're `findOneOrSave`, never re-written.)
  @ReadOnly("upsert")
  @Nullable()
  @Field("url")
  artUrl!: string | null;

  /** Genre (the dimension); null when the song has no genre. */
  @ManyToOne(() => Genre, "songs")
  genre!: Genre | null;

  @Nullable()
  @Index()
  @RelationId<Song>("genre")
  @Field("string")
  genreId!: string | null;

  @OneToMany(() => Chart, "song")
  charts!: Chart[];

  // Denormalized, refreshed post-load (see ingest/refresh-counts). Indexed: it's
  // the default search/browse sort (popularity).
  @Index()
  @Default(0)
  @Field("integer")
  chartCount!: number;

  /** Popularity: +1 when a user subscribes to this song, −1 on unsubscribe (wired with the user
   *  feature). Indexed for sort/prioritisation; 0 for everyone until then. */
  @Index()
  @Default(0)
  @Field("integer")
  popularity!: number;

  /** Newest chart's modifiedAt (MAX over the song's charts), denormalized so the
   *  "recently updated" search sort is a plain indexed column. Refreshed post-load. */
  @Nullable()
  @Index()
  @Field("timestamp")
  lastModifiedAt!: Date | null;

  @OneToMany(() => SetlistSong, "song")
  setlistSongs!: SetlistSong[];

  @OneToMany(() => SongLink, "song")
  links!: SongLink[];

  /** LRCLIB lyrics — at most one row (SongLyrics is unique on songId); see SongLyrics. */
  @OneToMany(() => SongLyrics, "song")
  lyrics!: SongLyrics[];
}
