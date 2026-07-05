/**
 * Local filesystem access for the desktop app (Clone Hero songs folder). Web has no
 * implementation (browser sandbox) — features that need it are desktop-gated.
 */
export interface FileSystemService {
  /** The configured Clone Hero songs directory, or null if not yet located. */
  songsDir(): Promise<string | null>;
  /** True when a chart with this hash already exists locally (skip re-download). */
  has(chartHash: string): Promise<boolean>;
}
