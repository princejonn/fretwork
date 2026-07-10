import { AppShell, AppTheme, MediaExclusivityProvider } from "@fretwork/ui";
import { Stack } from "@mui/material";
import type { FC, PropsWithChildren } from "react";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ChartPlayerContainer } from "./containers/ChartPlayerContainer";
import { GlobalSearchContainer } from "./containers/GlobalSearchContainer";
import { LanguageSwitcherContainer } from "./containers/LanguageSwitcherContainer";
import { MiniPlayerContainer } from "./containers/MiniPlayerContainer";
import { ThemeModeSwitcherContainer } from "./containers/ThemeModeSwitcherContainer";
import { useNavItems } from "./hooks/nav";
import { ChartPlayerProviderContainer } from "./player/ChartPlayerProviderContainer";
import { PlayerProviderContainer } from "./player/PlayerProviderContainer";
import { ApiProvider } from "./providers/ApiProvider";
import { AppPlatformProvider } from "./providers/AppPlatformProvider";
import { QueryProvider } from "./providers/QueryProvider";
import { AlbumDetailPage } from "./routes/AlbumDetailPage";
import { AlbumsPage } from "./routes/AlbumsPage";
import { ArtistDetailPage } from "./routes/ArtistDetailPage";
import { ArtistsPage } from "./routes/ArtistsPage";
import { FestivalPage } from "./routes/FestivalPage";
import { GenreDetailPage } from "./routes/GenreDetailPage";
import { GenresPage } from "./routes/GenresPage";
import { HomePage } from "./routes/HomePage";
import { SearchPage } from "./routes/SearchPage";
import { SetlistDetailPage } from "./routes/SetlistDetailPage";
import { SetlistsPage } from "./routes/SetlistsPage";
import { SettingsPage } from "./routes/SettingsPage";
import { SongDetailPage } from "./routes/SongDetailPage";
import { CombineProviders } from "./utils/combine-providers";

const Shell: FC<PropsWithChildren> = ({ children }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navItems = useNavItems();
  return (
    <>
      <AppShell
        navItems={navItems}
        activePath={pathname}
        onNavigate={(path) => navigate(path)}
        search={<GlobalSearchContainer />}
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
          and the chart player are mutually exclusive (media-exclusivity coordinator). */}
      <MiniPlayerContainer />
      <ChartPlayerContainer />
    </>
  );
};

// Global providers, outermost first. Each is children-only so CombineProviders can flatten them.
// MediaExclusivityProvider wraps BOTH players so they coordinate (only one plays at a time).
const providers = [
  AppTheme,
  AppPlatformProvider,
  QueryProvider,
  ApiProvider,
  MediaExclusivityProvider,
  PlayerProviderContainer,
  ChartPlayerProviderContainer,
];

export const App = () => (
  <CombineProviders providers={providers}>
    <BrowserRouter>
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
            path="/settings"
            element={<SettingsPage />}
          />
        </Routes>
      </Shell>
    </BrowserRouter>
  </CombineProviders>
);
