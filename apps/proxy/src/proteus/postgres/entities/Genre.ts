import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  Nullable,
  OneToMany,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Chart } from "./Chart.js";
import { Song } from "./Song.js";

@Entity()
export class Genre extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "gnr" })
  id!: string;

  /** Display name as credited (first-seen casing). */
  @Field("string")
  name!: string;

  /** Folded, for matching/dedupe (see @fretwork/core fold). The real dedup key —
   *  "Rock" / "rock" / "Rock " collapse to one genre. */
  @Unique()
  @Field("string")
  normalizedName!: string;

  @OneToMany(() => Chart, "genre")
  charts!: Chart[];

  // Denormalized counts, refreshed post-load (see ingest/refresh-counts).
  // Indexed: default sorts for the genres browse list.
  @Index()
  @Default(0)
  @Field("integer")
  chartCount!: number;

  @OneToMany(() => Song, "genre")
  songs!: Song[];

  @Index()
  @Default(0)
  @Field("integer")
  songCount!: number;

  /** Popularity: rolled up from song subscriptions in this genre (wired with the user feature).
   *  Indexed for sort; 0 until then. */
  @Index()
  @Default(0)
  @Field("integer")
  popularity!: number;

  /** Representative art (latest-by-year album's md5 among its songs), denormalized for cards. */
  @Nullable()
  @Field("string")
  albumArtMd5!: string | null;
}
