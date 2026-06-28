import { Entity, Generated, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

@Entity()
export class DrumType extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "drm" })
  id!: string;
}
