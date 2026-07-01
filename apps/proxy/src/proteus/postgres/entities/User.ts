import {
  Default,
  Entity,
  Field,
  Generated,
  Nullable,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

/**
 * A canonical user account. Identity is one-to-many: a User owns one
 * UserIdentity per connected provider (Google/Discord), so the same person can
 * link both. We keep only what's needed to recognize + display them — `email`
 * (the recognizable anchor + verified-email auto-link key) and `displayName` —
 * no other PII. Everything else (library, settings) hangs off `userId`.
 */
@Entity()
export class User extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "usr" })
  id!: string;

  /**
   * Recognizable anchor + verified-email auto-link key; null when no provider
   * shared a verified email. Unique among non-null values (Postgres allows many
   * NULLs), so a verified email maps to exactly one account.
   */
  @Nullable()
  @Unique()
  @Field("string")
  email!: string | null;

  /** Shown in the UI; seeded from the first provider, user-editable later. */
  @Field("string")
  displayName!: string;

  @Nullable()
  @Field("string")
  avatarUrl!: string | null;

  @Default(false)
  @Field("boolean")
  isAdmin!: boolean;
}
