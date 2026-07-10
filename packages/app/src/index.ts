// @fretwork/app — the shared renderer both apps mount. Web passes a BrowserRouter + browser platform;
// desktop passes a HashRouter + the desktop platform (download + local-library capabilities).
export { FretworkApp, type FretworkAppProps } from "./FretworkApp";
export { PlatformProvider, usePlatform } from "./platform/platform-context";
// Shared renderer platform impls, reused by every renderer that has localStorage (web + desktop).
export { localSettingsStore } from "./platform/local-settings-store";
export { anonymousAuthService } from "./platform/anonymous-auth-service";
