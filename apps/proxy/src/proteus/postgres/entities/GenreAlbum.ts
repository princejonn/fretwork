import { Entity, Field, Generated, PrimaryKeyField, Unique } from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

/**
 * Denormalized genre⇄album link carrying the album's genre-scoped song count.
 * A pure aggregate, rebuilt by refresh-counts after each load, so the stored
 * count stays accurate and is directly sortable — serving
 * `GET /v1/genres/:genreId/albums`. Queried by genreId only (covered by the
 * leading column of uq_genre_album), so no extra index is needed.
 */
@Entity()
@Unique<typeof GenreAlbum>(["genreId", "albumId"], { name: "uq_genre_album" })
export class GenreAlbum extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "gal" })
  id!: string;

  @Field("string")
  genreId!: string;

  @Field("string")
  albumId!: string;

  /** Count of this album's songs in this genre. */
  @Field("integer")
  songCount!: number;
}
