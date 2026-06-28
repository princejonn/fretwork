import { Default, Entity, Field, Generated, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

@Entity()
export class FilterFlag extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "flg" })
  id!: string;

  /** UI grouping, e.g. "notes", "media", "quality". */
  @Field("string")
  group!: string;

  /** Instrument context the flag applies to: "any" | "drums" | "nonDrums". */
  @Default("any")
  @Field("string")
  appliesTo!: string;
}
