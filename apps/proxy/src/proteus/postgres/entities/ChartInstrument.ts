import {
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  Nullable,
  PrimaryKeyField,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Chart } from "./Chart.js";

/** chart ⇄ instrument (+ rating). */
@Entity()
@Unique<typeof ChartInstrument>(["chartId", "instrumentId"], {
  name: "uq_chart_instrument",
})
export class ChartInstrument extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "cin" })
  id!: string;

  @ManyToOne(() => Chart, "instrumentLinks")
  chart!: Chart;

  @RelationId<ChartInstrument>("chart")
  @Field("string")
  chartId!: string;

  /** FK → Instrument (lookup; label via /config). */
  @Index()
  @Field("string")
  instrumentId!: string;

  /** diff_* intensity 0–6, or null when unknown ("?"). */
  @Nullable()
  @Field("integer")
  rating!: number | null;
}
