/**
 * Build a deep-link into the advanced search, pre-filled with entity-**id** facets. The search screen
 * reads these params (`?artist=`, `?album=`, `?genre=`, `?author=`) as id picks (it filters songs by
 * id, and resolves the chip names) — so a browse cross-link (e.g. "all songs by this artist", or an
 * artist inside a genre) lands on that filtered song list. Pass ids (`art_…`/`alb_…`/…), not names.
 * Empty facets are omitted.
 */
export const searchUrl = (facets: {
  artist?: string | null;
  album?: string | null;
  genre?: string | null;
  author?: string | null;
}): string => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(facets)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
};
