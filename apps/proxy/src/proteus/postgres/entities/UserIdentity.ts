import {
  Entity,
  Enum,
  Field,
  Generated,
  Index,
  Nullable,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

/** The external providers a user can sign in with / link. */
export enum AuthProvider {
  Google = "google",
  Discord = "discord",
}

/**
 * One connected provider account for a User. `(provider, subject)` is unique — a
 * given Google/Discord account maps to exactly one User. A User may own several
 * (account linking). `handle`/`email`/`avatarUrl` are the per-provider display
 * bits, refreshed on each login.
 */
@Entity()
@Unique<typeof UserIdentity>(["provider", "subject"], {
  name: "uq_identity_provider_subject",
})
export class UserIdentity extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "uid" })
  id!: string;

  /** FK → User. */
  @Index()
  @Field("string")
  userId!: string;

  @Enum(AuthProvider)
  @Field("enum")
  provider!: AuthProvider;

  /** The provider's stable account id (Google `sub`, Discord `id`). */
  @Field("string")
  subject!: string;

  /** Provider display handle (Google name, Discord global_name/username). */
  @Nullable()
  @Field("string")
  handle!: string | null;

  @Nullable()
  @Field("string")
  email!: string | null;

  @Nullable()
  @Field("string")
  avatarUrl!: string | null;
}
