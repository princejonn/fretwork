import {
  Entity,
  Enum,
  Field,
  Generated,
  Index,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

/** What a user can subscribe to. Extensible — add album/genre/artist later. */
export enum SubscriptionSubject {
  Song = "song",
  Chart = "chart",
  Author = "author",
  Setlist = "setlist",
}

/**
 * A user's subscription to some catalog thing — a chart (their download/library +
 * re-sync set), a song, an author (follow their new charts), or a setlist/tracklist.
 * Polymorphic by (subjectType, subjectId); `createdAt` is when they subscribed.
 * Unique per (user, subjectType, subjectId).
 */
@Entity()
@Unique<typeof UserSubscription>(["userId", "subjectType", "subjectId"], {
  name: "uq_user_subscription",
})
export class UserSubscription extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "usb" })
  id!: string;

  /** FK → User. */
  @Index()
  @Field("string")
  userId!: string;

  @Enum(SubscriptionSubject)
  @Field("enum")
  subjectType!: SubscriptionSubject;

  /** The id of the subscribed thing (Chart cht_, Song sng_, Author aut_, Setlist stl_). */
  @Field("string")
  subjectId!: string;
}
