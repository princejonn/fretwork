import {
  Default,
  Entity,
  Field,
  Generated,
  Index,
  ManyToOne,
  Nullable,
  OneToMany,
  PrimaryKeyField,
  RelationId,
  Unique,
} from "@lindorm/proteus";
import { BaseEntity } from "./BaseEntity.js";
import { SetlistSong } from "./SetlistSong.js";

/**
 * A setlist — a game/collection (parent) or one of its source-categories (child).
 * Two levels: a parent groups its children (e.g. "Rock Band 3" ← "Rock Band 3"
 * on-disc + "Rock Band 3 DLC"); a child maps 1:1 to an enchor `source` (packName)
 * and carries its role (official/dlc/…). Community sources with no sub-structure
 * are standalone leaves (no parent). Song membership hangs off children/leaves via
 * SetlistSong.
 */
@Entity()
export class Setlist extends BaseEntity {
  @PrimaryKeyField()
  @Generated("lindorm_id", { namespace: "stl" })
  id!: string;

  /** Slugified name, e.g. "rock-band-3", "rock-band-3-dlc", "custom-songs-central". */
  @Unique()
  @Field("string")
  slug!: string;

  // Trigram GIN index powers relevance setlist search (exact/prefix/contains/fuzzy); auto-enables pg_trgm.
  @Index({ using: "gin", opclass: "gin_trgm_ops" })
  @Field("string")
  name!: string;

  /** FK → SetlistCategory (game/custom/…; label via /config). On the parent/leaf. */
  @Index()
  @Field("string")
  categoryId!: string;

  /** Parent setlist (the game/collection); null for top-level. Children join through it. */
  @ManyToOne(() => Setlist, "children")
  parent!: Setlist | null;

  @Nullable()
  @Index()
  @RelationId<Setlist>("parent")
  @Field("string")
  parentId!: string | null;

  @OneToMany(() => Setlist, "parent")
  children!: Setlist[];

  /** FK → SetlistRole (official/dlcPack/dlcSingle/track) — a child's category; null for parents. */
  @Nullable()
  @Index()
  @Field("string")
  roleId!: string | null;

  /** The enchor source (packName) this leaf/child maps to; null for parents. */
  @Nullable()
  @Index()
  @Field("string")
  sourceName!: string | null;

  @Default(0)
  @Field("integer")
  displayOrder!: number;

  /** Denormalized, refreshed each build: a leaf/child's direct membership count;
   *  a parent's is the sum across its children. Backs the browse list/detail. */
  @Default(0)
  @Field("integer")
  songCount!: number;

  /** Denormalized child setlist count (0 for children/leaves). */
  @Default(0)
  @Field("integer")
  childCount!: number;

  /** Popularity: rolled up from subscriptions to the songs/charts in this setlist (wired with the
   *  user feature). Indexed for sort; 0 until then. */
  @Index()
  @Default(0)
  @Field("integer")
  popularity!: number;

  @Nullable()
  @Field("text")
  description!: string | null;

  @Nullable()
  @Field("url")
  artUrl!: string | null;

  @OneToMany(() => SetlistSong, "setlist")
  songs!: SetlistSong[];
}
