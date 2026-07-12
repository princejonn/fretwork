import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  Nullable,
  OneToMany,
  PrimaryKeyField,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { ChartAuthor } from "./ChartAuthor.js";
import { ChartInstrument } from "./ChartInstrument.js";
import { Genre } from "./Genre.js";
import { Song } from "./Song.js";

@Entity()
export class Chart extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "cht" })
  id!: string;

  // enchor identifiers (referenced)
  @Unique()
  @Field("integer")
  enchorChartId!: number;

  @Unique()
  @Field("url")
  downloadUrl!: string;

  @Index()
  @Field("string")
  chartHash!: string;

  /** enchor's file-content MD5 — the `<md5>.sng` download identity (computed via scan-chart). The
   *  desktop scanner matches an installed chart's scan-chart md5 against this to flag "installed". A
   *  persisted field (not derived from the download URL) so it survives an enchor URL-format change or a
   *  self-hosted media cache. Nullable only for pre-md5 rows (one-time backfill); new ingests always set it. */
  @Nullable()
  @Field("string")
  md5!: string | null;

  /** Version- and rename-proof content fingerprint (`@fretwork/core` `chartFingerprint`: per-tier note
   *  counts + peak NPS, audio length, instrument set) — computed in JS at load time (SQL can't match the
   *  float rounding). Indexed so `POST /v1/library/resolve` can exact-match an uploaded scan's keys with
   *  `content_key = ANY(...)`. Also read by the search/browse projections (fallback: recompute if null).
   *  Nullable only for pre-column rows (one-time backfill); new loads always set it. */
  @Nullable()
  @Index()
  @Field("string")
  contentKey!: string | null;

  @Nullable()
  @Field("url")
  artUrl!: string | null;

  @Nullable()
  @Field("string")
  icon!: string | null;

  /** Friendly source/pack name (enchor's packName), e.g. "Rock Band Network";
   *  null for loose community/custom charts. Derived at ingest — searched as text. */
  @Nullable()
  @Field("string")
  source!: string | null;

  // grouping
  @ManyToOne(() => Song, "charts")
  song!: Song;

  // Indexed: song -> charts is the hot join for the search projection.
  @Index()
  @RelationId<Chart>("song")
  @Field("string")
  songId!: string;

  // per-chart metadata (genuine overrides, not duplicated song data)
  @Nullable()
  @Field("string")
  name!: string | null;

  @Nullable()
  @Field("string")
  artist!: string | null;

  @Nullable()
  @Field("string")
  album!: string | null;

  @Nullable()
  @Field("string")
  year!: string | null;

  @ManyToOne(() => Genre, "charts")
  genre!: Genre | null;

  @Nullable()
  @RelationId<Chart>("genre")
  @Field("string")
  genreId!: string | null;

  // Denormalised chart facets (rebuilt at ingest from the ChartInstrument / ChartDifficulty /
  // ChartAuthor / ChartIssue junctions by refresh-chart-facets), so the hot filters — browse's
  // required-settings filter AND search's chart-fragment — become one GIN `@>` containment test /
  // indexed lookup instead of per-row EXISTS joins through the junctions.
  //   instrumentKeys           — the chart's instrument config keys (browse + search instrument filter)
  //   difficultyKeys           — the difficulty tiers it charts, across instruments (search difficulty filter)
  //   instrumentDifficultyKeys — per-instrument `<instrument>:<tier>` pairs, so browse's required filter
  //                              tests "guitar at expert" (per-instrument), not just chart-level tiers
  //   issueCodes               — the chart's problem codes (search issue filter)
  //   primaryAuthorId          — its position-0 author (browse required-author + the download pick)
  @Index({ using: "gin" })
  @Default([])
  @Field("array", { arrayType: "string" })
  instrumentKeys!: string[];

  @Index({ using: "gin" })
  @Default([])
  @Field("array", { arrayType: "string" })
  difficultyKeys!: string[];

  @Index({ using: "gin" })
  @Default([])
  @Field("array", { arrayType: "string" })
  instrumentDifficultyKeys!: string[];

  @Index({ using: "gin" })
  @Default([])
  @Field("array", { arrayType: "string" })
  issueCodes!: string[];

  @Nullable()
  @Index()
  @Field("string")
  primaryAuthorId!: string | null;

  // lookups by FK id (labels via /config)
  @Index()
  @Field("string")
  variantId!: string;

  @Nullable()
  @Index()
  @Field("string")
  drumTypeId!: string | null;

  @Default(false)
  @Field("boolean")
  drumsReviewed!: boolean;

  // numeric facets — lengthSec in SECONDS; avgNps/maxNps derived from notesData
  // (enchor returns neither `intensity` nor `avgNps` on the row — verified).
  @Nullable()
  @Field("integer")
  lengthSec!: number | null;

  @Nullable()
  @Field("integer")
  yearNum!: number | null;

  // NPS are derived measurements, not exact values — REAL/float, so pg returns
  // them as JS numbers natively (NUMERIC would come back as a string; see F16).
  @Nullable()
  @Field("real")
  avgNps!: number | null;

  @Nullable()
  @Field("real")
  maxNps!: number | null;

  // boolean flags (hasFlexLanes = enchor's real notesData key, not hasRollLanes)
  @Default(false)
  @Field("boolean")
  hasSoloSections!: boolean;

  @Default(false)
  @Field("boolean")
  hasForcedNotes!: boolean;

  @Default(false)
  @Field("boolean")
  hasOpenNotes!: boolean;

  @Default(false)
  @Field("boolean")
  hasTapNotes!: boolean;

  @Default(false)
  @Field("boolean")
  hasLyrics!: boolean;

  @Default(false)
  @Field("boolean")
  hasVocals!: boolean;

  @Default(false)
  @Field("boolean")
  hasFlexLanes!: boolean;

  @Default(false)
  @Field("boolean")
  has2xKick!: boolean;

  @Default(false)
  @Field("boolean")
  hasVideoBackground!: boolean;

  @Default(false)
  @Field("boolean")
  modchart!: boolean;

  /** Total chart problems (sum of `ChartIssue.count` across codes) — the denormalized aggregate of
   *  the `ChartIssue` relation. Replaces the old `hasIssues` boolean: drives identity ranking
   *  (fewer wins), the "clean charts only" filter (`= 0`), and a cheap badge without loading the
   *  list. Indexed for that filter/sort. Written atomically with the ChartIssue rows at ingest. */
  @Index()
  @Default(0)
  @Field("integer")
  issueCount!: number;

  @Index()
  @Field("timestamp")
  modifiedAt!: Date;

  /** Popularity: +1 when a user subscribes to this chart, −1 on unsubscribe (charts are the actual
   *  subscription unit; rolls up to song/album/artist/genre/setlist). Wired with the user feature;
   *  indexed for sort; 0 until then. */
  @Index()
  @Default(0)
  @Field("integer")
  popularity!: number;

  @OneToMany(() => ChartAuthor, "chart")
  authorLinks!: ChartAuthor[];

  @OneToMany(() => ChartInstrument, "chart")
  instrumentLinks!: ChartInstrument[];
}
