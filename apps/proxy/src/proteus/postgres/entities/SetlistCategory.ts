import { Entity, Generated, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

/** game | festival | movie | tv | custom… (admin-extensible). */
@Entity()
export class SetlistCategory extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "cat" })
  id!: string;
}
