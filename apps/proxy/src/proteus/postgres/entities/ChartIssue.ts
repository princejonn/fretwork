import {
  Entity,
  Field,
  Generated,
  Index,
  Nullable,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

/**
 * One aggregated problem on a chart, grouped by code (enchor's folder/metadata/note issue arrays,
 * collapsed to `code → count` — a chart can have thousands of raw note issues, all noise beyond the
 * count). Backs the `issues` search filter (which problem codes a chart has) + the song-detail
 * problem list. Codes are stored verbatim (client i18n-translates them); `sample` keeps enchor's raw
 * English detail as a fallback. Grain: chart × code.
 */
@Entity()
@Unique<typeof ChartIssue>(["chartId", "code"], { name: "uq_chart_issue" })
export class ChartIssue extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "cis" })
  id!: string;

  // chartId leads uq_chart_issue, covering the chart_id lookup in the search EXISTS; `code`
  // gets its own index for the IN(...) filter.
  @Field("string")
  chartId!: string;

  /** enchor issue code, e.g. "albumArtSize", "badSustainGap". Stored verbatim (may be unseen). */
  @Index()
  @Field("string")
  code!: string;

  /** Which enchor array it came from: "folder" | "metadata" | "note" — the client's display group. */
  @Field("string")
  group!: string;

  /** Occurrences of this code on the chart (17k `badSustainGap` → one row, count 17000). */
  @Field("integer")
  count!: number;

  /** A representative detail (first occurrence; note-issue `[mm:ss]:` timestamp stripped). */
  @Nullable()
  @Field("string")
  sample!: string | null;
}
