import {
  Entity,
  Field,
  Generated,
  ManyToOne,
  OneToMany,
  PrimaryKeyField,
  RelationId,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Setlist } from "./Setlist.js";
import { SetlistSong } from "./SetlistSong.js";

/** A named multi-song DLC pack within a setlist. */
@Entity()
export class DlcPack extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "pak" })
  id!: string;

  @ManyToOne(() => Setlist, "packs")
  setlist!: Setlist;

  @RelationId<DlcPack>("setlist")
  @Field("string")
  setlistId!: string;

  /** "Metallica Pack 01". */
  @Field("string")
  name!: string;

  @OneToMany(() => SetlistSong, "pack")
  songs!: SetlistSong[];
}
