import {
  Entity,
  Field,
  Generated,
  OneToMany,
  PrimaryKeyField,
  RelationCount,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { Chart } from "./Chart.js";
import { Song } from "./Song.js";

@Entity()
export class Genre extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "gnr" })
  id!: string;

  @Unique()
  @Field("string")
  name!: string;

  @OneToMany(() => Chart, "genre")
  charts!: Chart[];

  @RelationCount<Genre>("charts")
  @Field("integer")
  chartCount!: number;

  @OneToMany(() => Song, "genre")
  songs!: Song[];

  @RelationCount<Genre>("songs")
  @Field("integer")
  songCount!: number;
}
