/** Escape LIKE/ILIKE wildcards (`%`, `_`, `\`) so a user's browse filter text matches literally
 *  (Postgres uses `\` as the default ILIKE escape char). */
export const escapeLike = (value: string): string => value.replace(/[\\%_]/g, "\\$&");
