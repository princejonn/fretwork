import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DownloadProvider, useDownload } from "./DownloadProvider";

// The provider pulls its capabilities from three hooks; mock them so the test drives the download
// service + settings directly (no real platform/library/settings providers needed).
const { mockDownload, mockRescan } = vi.hoisted(() => ({
  mockDownload: vi.fn(),
  mockRescan: vi.fn(),
}));

vi.mock("../platform/platform-context", () => ({
  usePlatform: () => ({ downloadService: { download: mockDownload } }),
}));
vi.mock("../hooks/use-settings", () => ({
  useSettings: () => ({
    settings: {
      libraryFolders: [{ path: "/lib", isDefault: true }],
      chartFolderName: "{artist} - {name}",
      isSng: false,
    },
  }),
}));
vi.mock("../library/LibraryProvider", () => ({
  useInstalledLibrary: () => ({ rescan: mockRescan }),
}));

const song = { name: "Song", artist: "Artist" };
const chart = (id: string) => ({
  id,
  downloadUrl: `https://x/${id}.sng`,
  authors: ["C"],
});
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
