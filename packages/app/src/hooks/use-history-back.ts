import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Router history "back" — for the in-app back button (desktop has no browser chrome; a detail page
 * reached from e.g. a setlist has no breadcrumb trail to that setlist). `canGoBack` reads the entry
 * index React Router stores on `history.state` (maintained by both Browser + Hash routers), so the
 * button disables at the first entry instead of no-opping. Reading `useLocation()` keeps it fresh
 * across navigations.
 */
export const useHistoryBack = () => {
  const navigate = useNavigate();
  useLocation();
  const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
  const canGoBack = idx > 0;
  const goBack = useCallback(() => navigate(-1), [navigate]);
  return { goBack, canGoBack };
};
