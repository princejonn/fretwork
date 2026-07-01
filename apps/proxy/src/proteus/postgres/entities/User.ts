import {
  Default,
  Entity,
  Field,
  Generated,
  Nullable,
  PrimaryKeyField,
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

  /** Recognizable anchor + verified-email auto-link key; null if no provider shared one. */
  @Nullable()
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
