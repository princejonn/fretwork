import {
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  Nullable,
  PrimaryKeyField,
  RelationId,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Setlist } from "./Setlist.js";
import { Song } from "./Song.js";

/** THE membership: setlist ⇄ song (song-level, not chart-level). */
@Entity()
export class SetlistSong extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "sls" })
  id!: string;

  @ManyToOne(() => Setlist, "songs")
  setlist!: Setlist;

  // Hot join column: every tracklist page paginates SetlistSong by setlistId.
  @Index()
  @RelationId<SetlistSong>("setlist")
  @Field("string")
  setlistId!: string;

  /** Curated strings (also shown if unmatched). */
  @Field("string")
  artist!: string;

  @Field("string")
  name!: string;

  /** Resolved to our catalog (null → "missing": in the setlist but no chart exists). */
  @ManyToOne(() => Song, "setlistSongs")
  song!: Song | null;

  // Hot join column: the setlist-filtered search correlates on song_id.
  @Index()
  @Nullable()
  @RelationId<SetlistSong>("song")
  @Field("string")
  songId!: string | null;
}
