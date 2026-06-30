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
 * A charted difficulty tier for one instrument on one chart — the per-tier
 * breakdown from enchor's notesData (noteCounts / maxNps / trackHashes). Backs
 * the `difficulties` search filter (which tiers a chart offers) and carries the
 * per-tier note count, peak NPS, and track hash. Grain: chart × instrument ×
 * difficulty.
 */
@Entity()
@Unique<typeof ChartDifficulty>(["chartId", "instrumentId", "difficultyId"], {
  name: "uq_chart_instrument_difficulty",
})
export class ChartDifficulty extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "cdf" })
  id!: string;

  // chartId leads uq_chart_instrument_difficulty, covering the chart_id lookup in
  // the search EXISTS; difficulty_id gets its own index for the IN(...) filter.
  @Field("string")
  chartId!: string;

  /** FK → Instrument (lookup; label via /config). */
  @Field("string")
  instrumentId!: string;

  /** FK → Difficulty (lookup; easy/medium/hard/expert). */
  @Index()
  @Field("string")
  difficultyId!: string;

  /** Note count for this instrument+difficulty. */
  @Field("integer")
  noteCount!: number;

  /** Peak notes-per-second for this tier (measurement → real); null if unknown. */
  @Nullable()
  @Field("real")
  maxNps!: number | null;

  /** Per-tier track hash (download/dedup); null if absent. */
  @Nullable()
  @Field("string")
  trackHash!: string | null;
}
