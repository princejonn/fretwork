import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  OneToMany,
  PrimaryKeyField,
  RelationCount,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { ChartCharter } from "./ChartCharter.js";

@Entity()
export class Charter extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "cha" })
  id!: string;

  /** Display name as credited. */
  @Unique()
  @Field("string")
  name!: string;

  /** Folded, for matching/dedupe (see @fretwork/core normalizeCharterName). */
  @Index()
  @Field("string")
  normalizedName!: string;

  @Default(false)
  @Field("boolean")
  isOfficial!: boolean;

  @OneToMany(() => ChartCharter, "charter")
  chartLinks!: ChartCharter[];

  @RelationCount<Charter>("chartLinks")
  @Field("integer")
  chartCount!: number;
}
