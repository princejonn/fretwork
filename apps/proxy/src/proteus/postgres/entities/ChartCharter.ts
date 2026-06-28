import {
  Default,
  Entity,
  Field,
  Generated,
  ManyToOne,
  PrimaryKeyField,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Chart } from "./Chart.js";
import { Charter } from "./Charter.js";

/** chart ⇄ charter (co-credits). */
@Entity()
@Unique<typeof ChartCharter>(["chartId", "charterId"], { name: "uq_chart_charter" })
export class ChartCharter extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "ccr" })
  id!: string;

  @ManyToOne(() => Chart, "charterLinks")
  chart!: Chart;

  @RelationId<ChartCharter>("chart")
  @Field("string")
  chartId!: string;

  @ManyToOne(() => Charter, "chartLinks")
  charter!: Charter;

  @RelationId<ChartCharter>("charter")
  @Field("string")
  charterId!: string;

  /** Credit order (primary charter first). */
  @Default(0)
  @Field("integer")
  position!: number;
}
