import { Default, Entity, Field, Generated, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

@Entity()
export class SortOption extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "srt" })
  id!: string;

  /** "asc" | "desc" default for this field. */
  @Default("asc")
  @Field("string")
  defaultDirection!: string;
}
