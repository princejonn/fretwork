import "@fretwork/i18n"; // initialise the shared i18next singleton before anything renders
import { FretworkApp } from "@fretwork/app";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { API_BASE_URL } from "./config";
import { desktopPlatform } from "./platform/desktop-platform";

const root = document.getElementById("root");
if (!root) throw new Error("missing #root");

// Desktop shell: the shared renderer with a HashRouter (no server → no deep-link 404s) + the desktop
// platform. Settings live in the renderer's localStorage; download/library capabilities arrive later.
createRoot(root).render(
  <StrictMode>
    <FretworkApp
      platform={desktopPlatform}
      apiBaseUrl={API_BASE_URL}
      router="hash"
    />
  </StrictMode>,
);
