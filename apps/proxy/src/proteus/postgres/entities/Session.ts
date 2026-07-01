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

/** Where a session lives — drives its TTL (app ≈ 99y, web = 1y). */
export enum SessionKind {
  App = "app",
  Web = "web",
}

/**
 * A durable, revocable login session — the source of truth behind the bearer
 * token the client holds. We store only `tokenHash` (sha256 of the opaque token),
 * never the token itself, so a DB leak can't be replayed. Durable (Postgres, not
 * the ephemeral keyValue store) because the app session is effectively permanent;
 * revoked by deleting the row. Lookups cache via the proteus repository.
 */
@Entity()
export class Session extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "ses" })
  id!: string;

  /** FK → User. */
  @Index()
  @Field("string")
  userId!: string;

  @Enum(SessionKind)
  @Field("enum")
  kind!: SessionKind;

  /** sha256(opaque bearer token). */
  @Unique()
  @Field("string")
  tokenHash!: string;

  @Index()
  @Field("timestamp")
  expiresAt!: Date;
}
