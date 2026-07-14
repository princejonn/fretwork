/** The message of anything thrown — the one shape our never-throwing lyrics results report. */
export const errorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);
