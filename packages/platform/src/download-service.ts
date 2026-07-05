/**
 * Downloads a chart from a proxy-provided URL. Web = browser download (anchor / fetch → blob);
 * desktop = fetch into the Clone Hero songs folder over IPC. The URL is always built by the proxy
 * (`downloadUrl`); the client never constructs it.
 */
export interface DownloadService {
  /** Download the chart at `url` (the proxy's `downloadUrl`). `name` is a suggested filename. */
  download(url: string, name: string): Promise<void>;
}
