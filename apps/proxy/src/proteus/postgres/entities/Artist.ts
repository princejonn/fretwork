import {
  Entity,
  Field,
  Generated,
  OneToMany,
  PrimaryKeyField,
  RelationCount,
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

  @RelationCount<Artist>("songs")
  @Field("integer")
  songCount!: number;

  @OneToMany(() => Album, "artist")
  albums!: Album[];

  @RelationCount<Artist>("albums")
  @Field("integer")
  albumCount!: number;
}
