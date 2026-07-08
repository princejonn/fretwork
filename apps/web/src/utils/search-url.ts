/**
 * Build a deep-link into the advanced search, pre-filled with text facets. The search screen reads
 * these exact params (`?artist=`, `?album=`, `?genre=`, `?author=`) as fuzzy "contains" filters and
 * auto-opens the "More filters" panel — so a browse cross-link (e.g. an artist inside a genre) lands
 * on that filtered song list. Empty facets are omitted.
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
