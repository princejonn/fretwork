import { Entity, Field, Generated, Nullable, PrimaryKeyField } from "@lindorm/proteus";
import { LookupEntity } from "./LookupEntity.js";

@Entity()
export class Instrument extends LookupEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "ins" })
  id!: string;

  /** "fiveFret" | "sixFret" | "drums" | "keys" | "vocals" — for grouping in the UI. */
  @Field("string")
  family!: string;

  /** static.enchor.us/instrument-<key>.png */
  @Nullable()
  @Field("url")
  iconUrl!: string | null;
}
