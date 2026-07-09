import { escapeLike } from "../../../utils/escape-like.js";

/** At/below this length a browse `search` is treated as a PREFIX (`ab` → `ab%`) — autocomplete / A–Z
 *  letter-jump intent, where "starts with" is what people mean; longer text falls back to a general
 *  contains (`abba` → `%abba%`). A single letter from the letter bar is just a 1-char prefix. */
export const PREFIX_MAX_LENGTH = 2;

/** proteus criteria fragment for the browse name filter: prefix when short, contains when longer.
 *  LIKE wildcards (`%`, `_`, `\`) in the user's text are escaped so they match literally. */
export const nameFilter = (search: string): { name: { $ilike: string } } => {
  const escaped = escapeLike(search);
  const pattern = search.length <= PREFIX_MAX_LENGTH ? `${escaped}%` : `%${escaped}%`;
  return { name: { $ilike: pattern } };
};
