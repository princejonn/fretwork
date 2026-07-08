/** The active A–Z letter for the letter bar, derived from the browse query: a single ASCII letter
 *  (which the proxy prefix-matches) → its uppercase; anything else → no letter selected. */
export const activeLetter = (search: string): string | null =>
  /^[a-z]$/i.test(search) ? search.toUpperCase() : null;
