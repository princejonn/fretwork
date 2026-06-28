import {
  Entity,
  Field,
  Generated,
  Index,
  Nullable,
  OneToMany,
  PrimaryKeyField,
  RelationCount,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Chart } from "./Chart.js";
import { SetlistSong } from "./SetlistSong.js";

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
  @Field("string")
  name!: string;

  @Field("string")
  artist!: string;

  @Nullable()
  @Field("string")
  album!: string | null;

  @Nullable()
  @Field("string")
  year!: string | null;

  @Nullable()
  @Field("string")
  albumArtMd5!: string | null;

  /** FK → Genre (label served via /config; JOIN for display). */
  @Nullable()
  @Index()
  @Field("string")
  genreId!: string | null;

  @OneToMany(() => Chart, "song")
  charts!: Chart[];

  @RelationCount<Song>("charts")
  @Field("integer")
  chartCount!: number;

  @OneToMany(() => SetlistSong, "song")
  setlistSongs!: SetlistSong[];
}
