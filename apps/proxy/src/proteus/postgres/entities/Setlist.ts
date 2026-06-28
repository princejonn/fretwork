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
import { BaseEntity } from "./BaseEntity.js";
import { DlcPack } from "./DlcPack.js";
import { SetlistSong } from "./SetlistSong.js";

@Entity()
export class Setlist extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "stl" })
  id!: string;

  /** "rb1", "gh3", "fortnite-festival", "spiderman-2". */
  @Unique()
  @Field("string")
  slug!: string;

  @Field("string")
  name!: string;

  /** FK → SetlistCategory (grouping/display only; label via /config). */
  @Index()
  @Field("string")
  categoryId!: string;

  @Default(0)
  @Field("integer")
  displayOrder!: number;

  @Nullable()
  @Field("text")
  description!: string | null;

  @Nullable()
  @Field("url")
  artUrl!: string | null;

  /** Empty for festival / movie / custom (no enchor port). */
  @Default(() => [])
  @Field("array", { arrayType: "string" })
  officialIcons!: string[];

  @Default(() => [])
  @Field("array", { arrayType: "string" })
  dlcIcons!: string[];

  @OneToMany(() => SetlistSong, "setlist")
  songs!: SetlistSong[];

  @OneToMany(() => DlcPack, "setlist")
  packs!: DlcPack[];
}
