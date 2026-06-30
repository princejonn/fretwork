import { AbstractEntity, Cache, Default, Field, Unique } from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

/**
 * Shared shape for simple config lookups served to the client as dropdowns.
 * Immutable between seeds, so cache reads well past the 1m source default —
 * the seeder's repository.upsert invalidates on any re-seed.
 */
@Cache("6h")
@AbstractEntity()
export abstract class LookupEntity extends BaseEntity {
  /** Stable machine key used on the wire / in filters, e.g. "guitar", "expert". */
  @Unique()
  @Field("string")
  key!: string;

  /** Human label for the client UI, e.g. "Guitar", "Expert". */
  @Field("string")
  label!: string;

  /** Sort order within its dropdown. */
  @Default(0)
  @Field("integer")
  displayOrder!: number;
}
