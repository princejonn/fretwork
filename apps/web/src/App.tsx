import {
  ApiClientProvider,
  createApiClient,
  createQueryClient,
} from "@fretwork/api-client";
import { AppShell, AppTheme } from "@fretwork/ui";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "./config";
import { useNavItems } from "./nav";
import { AlbumsPage } from "./routes/AlbumsPage";
import { ArtistsPage } from "./routes/ArtistsPage";
import { GenresPage } from "./routes/GenresPage";
import { HomePage } from "./routes/HomePage";
import { SetlistsPage } from "./routes/SetlistsPage";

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
            </Routes>
          </Shell>
        </BrowserRouter>
      </ApiClientProvider>
    </QueryClientProvider>
  </AppTheme>
);
