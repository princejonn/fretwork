import { Entity, Generated, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

@Entity()
export class Variant extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "var" })
  id!: string;
}
