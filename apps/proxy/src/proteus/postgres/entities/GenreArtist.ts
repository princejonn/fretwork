import {
  Entity,
  Field,
  Generated,
  Index,
  PrimaryKeyField,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";

/**
 * Denormalized genre⇄artist link carrying the artist's genre-scoped song count.
 * A pure aggregate, rebuilt by refresh-counts after each load (the catalog is
 * read-only between loads), so the stored count stays accurate and is directly
 * sortable — serving both `GET /v1/genres/:genreId/artists` (by genreId) and
 * `GET /v1/artists/:artistId/genres` (by artistId).
 */
@Entity()
@Unique<typeof GenreArtist>(["genreId", "artistId"], { name: "uq_genre_artist" })
export class GenreArtist extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "gar" })
  id!: string;

  // genreId is covered by the leading column of uq_genre_artist; artistId needs
  // its own index for the artist→genres direction.
  @Field("string")
  genreId!: string;

  @Index()
  @Field("string")
  artistId!: string;

  /** Count of this artist's songs in this genre. */
  @Field("integer")
  songCount!: number;
}
