import {
  Default,
  Entity,
  Enum,
  Field,
  Generated,
  Nullable,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

export enum ScanSource {
  Enchor = "enchor",
  FestivalCatalog = "festival-catalog",
  FestivalDaily = "festival-daily",
}

@Entity()
export class ScanCheckpoint extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "scn" })
  id!: string;

  @Unique()
  @Enum(ScanSource)
  @Field("enum")
  source!: ScanSource;

  @Nullable()
  @Field("integer")
  lastChartIdAfter!: number | null;

  @Nullable()
  @Field("timestamp")
  lastModifiedAfter!: Date | null;

  @Nullable()
  @Field("timestamp")
  lastRunAt!: Date | null;

  @Default(() => ({}))
  @Field("json")
  stats!: Record<string, unknown>;
}
