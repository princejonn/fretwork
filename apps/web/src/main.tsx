import "@fretwork/i18n"; // initialise the shared i18next singleton before anything renders
import { FretworkApp } from "@fretwork/app";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { API_BASE_URL } from "./config";
import { browserPlatform } from "./platform/browser-platform";

const root = document.getElementById("root");
if (!root) throw new Error("missing #root");

// The web shell: mount the shared renderer with a browser history + the browser platform (settings +
// anonymous auth; no download/library capabilities → those features stay gated off on web).
createRoot(root).render(
  <StrictMode>
    <FretworkApp
      platform={browserPlatform}
      apiBaseUrl={API_BASE_URL}
      router="browser"
    />
  </StrictMode>,
);
