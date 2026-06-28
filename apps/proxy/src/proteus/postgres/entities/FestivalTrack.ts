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
import { FestivalRotation } from "./FestivalRotation.js";

@Entity()
export class FestivalTrack extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "fes" })
  id!: string;

  /** Epic spark-tracks key. */
  @Unique()
  @Field("string")
  sparkId!: string;

  @Nullable()
  @Index()
  @Field("string")
  isrc!: string | null;

  @Field("string")
  title!: string;

  @Field("string")
  artist!: string;

  @Nullable()
  @Field("integer")
  releaseYear!: number | null;

  /** FK → Genre. */
  @Nullable()
  @Index()
  @Field("string")
  genreId!: string | null;

  @Nullable()
  @Field("integer")
  bpm!: number | null;

  @Nullable()
  @Field("integer")
  durationSec!: number | null;

  @Default(() => ({}))
  @Field("json")
  difficulties!: Record<string, number>;

  @Nullable()
  @Field("url")
  cover!: string | null;

  @Nullable()
  @Field("url")
  previewUrl!: string | null;

  @Default(false)
  @Field("boolean")
  isEpicOriginal!: boolean;

  /** FK → Setlist (the festival setlist this track belongs to). */
  @Index()
  @Field("string")
  setlistId!: string;

  /** FK → Song (best enchor community match, null = unmatched). */
  @Nullable()
  @Index()
  @Field("string")
  matchedSongId!: string | null;

  @OneToMany(() => FestivalRotation, "track")
  rotations!: FestivalRotation[];
}
