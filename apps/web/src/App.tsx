import {
  ApiClientProvider,
  createApiClient,
  createQueryClient,
} from "@fretwork/api-client";
import { AppShell, AppTheme } from "@fretwork/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "@mui/material";
import type { ReactNode } from "react";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "./config";
import { LanguageSwitcherContainer } from "./containers/LanguageSwitcherContainer";
import { ThemeModeSwitcherContainer } from "./containers/ThemeModeSwitcherContainer";
import { useNavItems } from "./nav";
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

// Base = the proxy host; endpoints carry their own version. Config-driven CORS on the proxy lets the
// browser call it cross-origin (dev) or from the deployed origin (prod).
const apiClient = createApiClient({ baseUrl: API_BASE_URL });
const queryClient = createQueryClient();

const Shell = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const navItems = useNavItems();
  return (
    <AppShell
      navItems={navItems}
      activePath={pathname}
      onNavigate={(path) => navigate(path)}
      sidebarFooter={
        <Stack spacing={0.5}>
          <ThemeModeSwitcherContainer />
          <LanguageSwitcherContainer />
        </Stack>
      }
    >
      {children}
    </AppShell>
  );
};

export const App = () => (
  <AppTheme>
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={apiClient}>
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
      </ApiClientProvider>
    </QueryClientProvider>
  </AppTheme>
);
