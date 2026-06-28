import { Entity, Generated, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

/** A song's role in a setlist: official | dlcPack | dlcSingle | track. */
@Entity()
export class SetlistRole extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "rol" })
  id!: string;
}
