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
import { Author } from "./Author.js";

/** chart ⇄ author (co-credits). */
@Entity()
@Unique<typeof ChartAuthor>(["chartId", "authorId"], { name: "uq_chart_author" })
export class ChartAuthor extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "cau" })
  id!: string;

  @ManyToOne(() => Chart, "authorLinks")
  chart!: Chart;

  @RelationId<ChartAuthor>("chart")
  @Field("string")
  chartId!: string;

  @ManyToOne(() => Author, "chartLinks")
  author!: Author;

  @RelationId<ChartAuthor>("author")
  @Field("string")
  authorId!: string;

  /** Credit order (primary author first). */
  @Default(0)
  @Field("integer")
  position!: number;
}
