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
import { DlcPack } from "./DlcPack.js";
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

  @RelationId<SetlistSong>("setlist")
  @Field("string")
  setlistId!: string;

  /** Curated strings (also shown if unmatched). */
  @Field("string")
  artist!: string;

  @Field("string")
  name!: string;

  /** FK → SetlistRole (official | dlcPack | dlcSingle | track). */
  @Index()
  @Field("string")
  roleId!: string;

  /** Set when role = dlcPack. */
  @ManyToOne(() => DlcPack, "songs")
  pack!: DlcPack | null;

  @Nullable()
  @RelationId<SetlistSong>("pack")
  @Field("string")
  packId!: string | null;

  /** Resolved to our catalog (null → "missing": in the setlist but no chart exists). */
  @ManyToOne(() => Song, "setlistSongs")
  song!: Song | null;

  @Nullable()
  @RelationId<SetlistSong>("song")
  @Field("string")
  songId!: string | null;
}
