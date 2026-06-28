import {
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  PrimaryKeyField,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { FestivalTrack } from "./FestivalTrack.js";

/** Structured "free today" history — one row per free-day. */
@Entity()
@Unique<typeof FestivalRotation>(["trackId", "date"], { name: "uq_rotation" })
export class FestivalRotation extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "rot" })
  id!: string;

  @ManyToOne(() => FestivalTrack, "rotations")
  track!: FestivalTrack;

  @RelationId<FestivalRotation>("track")
  @Field("string")
  trackId!: string;

  /** UTC date the track was free. */
  @Index()
  @Field("date")
  date!: string;
}
