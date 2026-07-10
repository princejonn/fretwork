// The proxy base URL the desktop renderer talks to. Dev points at the local proxy (VITE_API_BASE_URL
// override, default http://localhost:53000 — same as the web app); a packaged build overrides to the
// deployed proxy origin. Each endpoint carries its own version prefix (/v1/…).
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:53000";
