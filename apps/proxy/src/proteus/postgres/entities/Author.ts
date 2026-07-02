import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  OneToMany,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { ChartAuthor } from "./ChartAuthor.js";

@Entity()
export class Author extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "aut" })
  id!: string;

  /** Display name as credited. */
  @Field("string")
  name!: string;

  /** Folded, for matching/dedupe (see @fretwork/core normalizeAuthorName). The
   *  real dedup key — matches how the loader find-or-saves authors. */
  @Unique()
  @Field("string")
  normalizedName!: string;

  @Default(false)
  @Field("boolean")
  isOfficial!: boolean;

  @OneToMany(() => ChartAuthor, "author")
  chartLinks!: ChartAuthor[];

  // Denormalized, refreshed post-load (see ingest/refresh-counts).
  // Indexed: the default sort for the authors browse list.
  @Index()
  @Default(0)
  @Field("integer")
  chartCount!: number;
}
