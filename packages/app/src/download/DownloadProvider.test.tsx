import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DownloadProvider, useDownload } from "./DownloadProvider";

// The provider pulls its capabilities from three hooks; mock them so the test drives the download
// service + settings directly (no real platform/library/settings providers needed).
const { mockDownload, mockRescan, settings } = vi.hoisted(() => ({
  mockDownload: vi.fn(),
  mockRescan: vi.fn(),
  // Mutable so a test can flip `downloadVideos` before rendering.
  settings: {
    libraryFolders: [{ path: "/lib", isDefault: true }],
    chartFolderName: "{artist} - {name}",
    isSng: false,
    downloadVideos: false,
  },
}));

vi.mock("../platform/platform-context", () => ({
  usePlatform: () => ({ downloadService: { download: mockDownload } }),
}));
vi.mock("../hooks/use-settings", () => ({ useSettings: () => ({ settings }) }));
vi.mock("../library/LibraryProvider", () => ({
  useInstalledLibrary: () => ({ rescan: mockRescan }),
}));

const song = { name: "Song", artist: "Artist" };
const chart = (id: string) => ({
  id,
  downloadUrl: `https://x/${id}.sng`,
  authors: ["C"],
});
/** A chart WITH a video background: the proxy supplies both URLs (default = the `_novideo` variant). */
const videoChart = {
  id: "vid",
  downloadUrl: "https://x/m_novideo.sng",
  videoDownloadUrl: "https://x/m.sng",
  authors: ["C"],
};
const six = Array.from({ length: 6 }, (_, i) => ({ song, chart: chart(`c${i}`) }));

const Probe = () => {
  const d = useDownload();
  return (
    <>
      <span data-testid="active">{d.active}</span>
      <span data-testid="done">{d.done}</span>
      <span data-testid="snackDone">{d.snackbarDone}</span>
      <span data-testid="snackVisible">{String(d.snackbarVisible)}</span>
      <button
        data-testid="one-a"
        onClick={() => void d.download(song, chart("a"))}
      />
      <button
        data-testid="one-b"
        onClick={() => void d.download(song, chart("b"))}
      />
      <button
        data-testid="many"
        onClick={() => void d.downloadMany(six)}
      />
      <button
        data-testid="dismiss"
        onClick={() => d.dismissSnackbar()}
      />
      <button
        data-testid="video"
        onClick={() => void d.download(song, videoChart)}
      />
      <button
        data-testid="no-video-chart"
        onClick={() => void d.download(song, chart("plain"))}
      />
    </>
  );
};

const renderProvider = () =>
  render(
    <DownloadProvider>
      <Probe />
    </DownloadProvider>,
  );

beforeEach(() => {
  mockDownload.mockReset();
  mockRescan.mockReset();
  settings.downloadVideos = false;
});

// The `downloadVideos` setting used to be a DEAD TOGGLE — exposed in the UI but never read by the
// download path, so video charts always came down as the `_novideo` variant no matter what the user
// picked. These pin it.
describe("DownloadProvider — downloadVideos", () => {
  it("fetches the WITH-VIDEO url when the setting is on and the chart has a video", async () => {
    settings.downloadVideos = true;
    mockDownload.mockResolvedValue(undefined);
    renderProvider();

    fireEvent.click(screen.getByTestId("video"));
    await waitFor(() => expect(mockDownload).toHaveBeenCalledTimes(1));
    expect(mockDownload.mock.calls[0][0]).toMatchObject({ url: "https://x/m.sng" });
  });

  it("fetches the stripped (_novideo) url when the setting is off", async () => {
    settings.downloadVideos = false;
    mockDownload.mockResolvedValue(undefined);
    renderProvider();

    fireEvent.click(screen.getByTestId("video"));
    await waitFor(() => expect(mockDownload).toHaveBeenCalledTimes(1));
    expect(mockDownload.mock.calls[0][0]).toMatchObject({
      url: "https://x/m_novideo.sng",
    });
  });

  it("falls back to the default url when the setting is on but the chart has no video", async () => {
    settings.downloadVideos = true;
    mockDownload.mockResolvedValue(undefined);
    renderProvider();

    fireEvent.click(screen.getByTestId("no-video-chart"));
    await waitFor(() => expect(mockDownload).toHaveBeenCalledTimes(1));
    expect(mockDownload.mock.calls[0][0]).toMatchObject({
      url: "https://x/plain.sng",
    });
  });
});

describe("DownloadProvider", () => {
  it("shows the whole bulk batch as in-progress, not just what's transferring", async () => {
    mockDownload.mockImplementation(() => new Promise(() => {})); // stay pending
    renderProvider();
    fireEvent.click(screen.getByTestId("many"));
    // All six are enqueued upfront even though concurrency runs only a few at a time.
    await waitFor(() => expect(screen.getByTestId("active")).toHaveTextContent("6"));
  });

  it("scopes the snackbar counts to downloads since the last dismiss", async () => {
    mockDownload.mockResolvedValue(undefined);
    renderProvider();

    fireEvent.click(screen.getByTestId("one-a"));
    await waitFor(() => expect(screen.getByTestId("snackDone")).toHaveTextContent("1"));
    expect(screen.getByTestId("done")).toHaveTextContent("1");

    fireEvent.click(screen.getByTestId("dismiss"));
    await waitFor(() =>
      expect(screen.getByTestId("snackVisible")).toHaveTextContent("false"),
    );

    fireEvent.click(screen.getByTestId("one-b"));
    // The full history knows both downloads; the snackbar only the new one.
    await waitFor(() => expect(screen.getByTestId("done")).toHaveTextContent("2"));
    expect(screen.getByTestId("snackDone")).toHaveTextContent("1");
    expect(screen.getByTestId("snackVisible")).toHaveTextContent("true");
  });
});
