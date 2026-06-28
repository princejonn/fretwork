import { Entity, Generated, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

@Entity()
export class Difficulty extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "dif" })
  id!: string;
}
