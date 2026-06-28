import {
  AbstractEntity,
  CreateDateField,
  DeleteDateField,
  UpdateDateField,
  VersionField,
} from "@lindorm/proteus";

@AbstractEntity()
export abstract class BaseEntity {
  @VersionField()
  version!: number;

  @CreateDateField()
  createdAt!: Date;

  @UpdateDateField()
  updatedAt!: Date;

  /** Soft delete — enchor-unpublished charts are marked, never hard-deleted. */
  @DeleteDateField()
  deletedAt!: Date | null;
}
