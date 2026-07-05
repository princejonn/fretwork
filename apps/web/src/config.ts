// The proxy base URL — the host only; each endpoint carries its own version (/v1/…, later /v2/…).
// Dev talks to the local proxy directly (config-driven CORS lets the browser reach it); other
// environments override with VITE_API_BASE_URL (e.g. the deployed proxy origin).
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:53000";
