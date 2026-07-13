import { join } from "node:path";
import { app, BrowserWindow, shell } from "electron";
import { registerIpc } from "./ipc";
import { APP_ORIGIN, handleAppScheme, registerAppScheme } from "./protocol";

// Register `app://` as a privileged scheme — must happen before the app is ready.
registerAppScheme();

// Security posture, locked from day one (electron-plan.md §2): the renderer is untrusted Chromium —
// no Node, isolated context, sandboxed, web security on. This process (main) holds all privilege.
const createWindow = (): void => {
  const window = new BrowserWindow({
    width: 1280,
    height: 832,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Paint before showing — no white flash.
  window.on("ready-to-show", () => window.show());

  // Surface a broken preload loudly instead of a silently capability-less renderer.
  window.webContents.on("preload-error", (_event, path, error) => {
    console.error(`preload failed to load (${path}):`, error);
  });

  // External links open in the OS browser, never a second Electron window.
  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: "deny" };
  });

  // Dev: electron-vite serves the renderer over HTTP (HMR). Prod: the built renderer over `app://`
  // (a clean secure origin so the i18n http-backend can fetch `/locales`; `file://` can't).
  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  } else {
    void window.loadURL(`${APP_ORIGIN}/index.html`);
  }
};

void app.whenReady().then(() => {
  // Serve the built renderer (+ /locales) over app://. No-op in dev (loaded from the Vite server).
  handleAppScheme(join(import.meta.dirname, "../renderer"));
  registerIpc();
  createWindow();
  // macOS: re-open a window from the dock when none are open.
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// macOS convention: stay resident when all windows close (the dock icon persists).
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
