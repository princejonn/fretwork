import {
  Default,
  Entity,
  Field,
  Generated,
  OneToMany,
  PrimaryKeyField,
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

  // Denormalized counts, refreshed post-load (see ingest/refresh-counts).
  @Default(0)
  @Field("integer")
  chartCount!: number;

  @OneToMany(() => Song, "genre")
  songs!: Song[];

  @Default(0)
  @Field("integer")
  songCount!: number;
}
