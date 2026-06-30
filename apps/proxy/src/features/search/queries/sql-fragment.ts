/** A raw SQL fragment with 1-based ($1, $2, …) params — proteus re-bases them. */
export type SqlFrag = { sql: string; params: unknown[] };
