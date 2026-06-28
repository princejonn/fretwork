import { Entity, Field, PrimaryKey } from "@lindorm/proteus";

@Entity()
export class SampleEntity {
  @PrimaryKey()
  @Field("uuid")
  id!: string;

  @Field("date")
  createdAt!: Date;

  @Field("date")
  updatedAt!: Date;
}
