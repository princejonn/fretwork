import { ApiClientProvider, createApiClient } from "@fretwork/api-client";
import type { Platform } from "@fretwork/platform";
import { AppShell, AppTheme, MediaExclusivityProvider } from "@fretwork/ui";
import { Stack } from "@mui/material";
import { useMemo, type FC, type PropsWithChildren } from "react";
import {
  BrowserRouter,
  HashRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { ChartPlayerContainer } from "./containers/ChartPlayerContainer";
import { DownloadIndicatorContainer } from "./containers/DownloadIndicatorContainer";
import { DownloadStatusBarContainer } from "./containers/DownloadStatusBarContainer";
import { GlobalSearchContainer } from "./containers/GlobalSearchContainer";
import { LanguageSwitcherContainer } from "./containers/LanguageSwitcherContainer";
import { MiniPlayerContainer } from "./containers/MiniPlayerContainer";
import { ThemeModeSwitcherContainer } from "./containers/ThemeModeSwitcherContainer";
import { DownloadProvider, useDownload } from "./download/DownloadProvider";
import { useNavItems } from "./hooks/nav";
import { LibraryProvider } from "./library/LibraryProvider";
import { PlatformProvider } from "./platform/platform-context";
import { ChartPlayerProviderContainer } from "./player/ChartPlayerProviderContainer";
import { PlayerProviderContainer } from "./player/PlayerProviderContainer";
import { QueryProvider } from "./providers/QueryProvider";
import { AlbumDetailPage } from "./routes/AlbumDetailPage";
import { AlbumsPage } from "./routes/AlbumsPage";
import { ArtistDetailPage } from "./routes/ArtistDetailPage";
import { ArtistsPage } from "./routes/ArtistsPage";
import { FestivalPage } from "./routes/FestivalPage";
import { GenreDetailPage } from "./routes/GenreDetailPage";
import { GenresPage } from "./routes/GenresPage";
import { DownloadsPage } from "./routes/DownloadsPage";
import { HomePage } from "./routes/HomePage";
import { LibraryPage } from "./routes/LibraryPage";
import { SearchPage } from "./routes/SearchPage";
import { SetlistDetailPage } from "./routes/SetlistDetailPage";
import { SetlistsPage } from "./routes/SetlistsPage";
import { SettingsPage } from "./routes/SettingsPage";
import { SongDetailPage } from "./routes/SongDetailPage";
import { UnmatchedChartsPage } from "./routes/UnmatchedChartsPage";
import { CombineProviders } from "./utils/combine-providers";

const Shell: FC<PropsWithChildren> = ({ children }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navItems = useNavItems();
  // The download status widget sits at the bottom; lift the MiniPlayer above it when both are shown.
  const { snackbarVisible: downloadsVisible } = useDownload();
  return (
    <>
      <AppShell
        navItems={navItems}
        activePath={pathname}
        onNavigate={(path) => navigate(path)}
        search={<GlobalSearchContainer />}
        headerAction={<DownloadIndicatorContainer />}
        sidebarFooter={
          <Stack spacing={0.5}>
            <ThemeModeSwitcherContainer />
            <LanguageSwitcherContainer />
          </Stack>
        }
      >
        {children}
      </AppShell>
      {/* Fixed overlays, rendered outside <Routes> so they survive navigation. The audio MiniPlayer
          and the chart player are mutually exclusive (media-exclusivity coordinator); the download
          widget is independent and stacks below the MiniPlayer. */}
      <MiniPlayerContainer bottomOffset={downloadsVisible ? 72 : 0} />
      <DownloadStatusBarContainer />
      <ChartPlayerContainer />
    </>
  );
};

// Children-only providers (outermost first) — the stateless / self-contained ones flatten via
// CombineProviders. The two prop-bound providers (platform + api client) wrap it explicitly below.
const stackedProviders = [
  QueryProvider,
  MediaExclusivityProvider,
  PlayerProviderContainer,
  ChartPlayerProviderContainer,
  // Scans the local library (desktop) and holds the installed sets for the "installed" badges; a no-op
  // (empty sets) on web, where there's no scanner capability.
  LibraryProvider,
  // Chart download (desktop) — inside LibraryProvider so a completed download can trigger a re-scan.
  DownloadProvider,
];

export interface FretworkAppProps {
  /** Host capabilities injected at the root; capability presence gates each feature. */
  platform: Platform;
  /** Proxy base URL the api client talks to (each endpoint carries its own version prefix). */
  apiBaseUrl: string;
  /** History strategy: `browser` for the web app (real URLs), `hash` for desktop (no server). */
  router?: "browser" | "hash";
}

/** The shared Fretwork renderer, mounted by both web and desktop. Router + apiBaseUrl + platform are
 *  injected so the same tree runs against a browser history or a desktop HashRouter, and against any
 *  proxy origin, with the host's capabilities. */
export const FretworkApp: FC<FretworkAppProps> = ({
  platform,
  apiBaseUrl,
  router = "browser",
}) => {
  const apiClient = useMemo(() => createApiClient({ baseUrl: apiBaseUrl }), [apiBaseUrl]);
  const Router = router === "hash" ? HashRouter : BrowserRouter;
  return (
    <AppTheme>
      <PlatformProvider platform={platform}>
        <ApiClientProvider client={apiClient}>
          <CombineProviders providers={stackedProviders}>
            <Router>
              <Shell>
                <Routes>
                  <Route
                    path="/"
                    element={<HomePage />}
                  />
                  <Route
                    path="/search"
                    element={<SearchPage />}
                  />
                  <Route
                    path="/genres"
                    element={<GenresPage />}
                  />
                  <Route
                    path="/artists"
                    element={<ArtistsPage />}
                  />
                  <Route
                    path="/albums"
                    element={<AlbumsPage />}
                  />
                  <Route
                    path="/setlists"
                    element={<SetlistsPage />}
                  />
                  <Route
                    path="/festival"
                    element={<FestivalPage />}
                  />
                  <Route
                    path="/genres/:genreId"
                    element={<GenreDetailPage />}
                  />
                  <Route
                    path="/artists/:artistId"
                    element={<ArtistDetailPage />}
                  />
                  <Route
                    path="/albums/:albumId"
                    element={<AlbumDetailPage />}
                  />
                  <Route
                    path="/setlists/:setlistId"
                    element={<SetlistDetailPage />}
                  />
                  <Route
                    path="/songs/:songId"
                    element={<SongDetailPage />}
                  />
                  <Route
                    path="/library"
                    element={<LibraryPage />}
                  />
                  <Route
                    path="/library/unmatched"
                    element={<UnmatchedChartsPage />}
                  />
                  <Route
                    path="/downloads"
                    element={<DownloadsPage />}
                  />
                  <Route
                    path="/settings"
                    element={<SettingsPage />}
                  />
                </Routes>
              </Shell>
            </Router>
          </CombineProviders>
        </ApiClientProvider>
      </PlatformProvider>
    </AppTheme>
  );
};
