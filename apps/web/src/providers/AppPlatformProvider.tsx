import type { FC, PropsWithChildren } from "react";
import { browserPlatform } from "../platform/browser-platform";
import { PlatformProvider } from "../platform/platform-context";

/** Self-contained platform provider (children-only, for CombineProviders) — injects the web
 *  {@link browserPlatform}. Mirrors ApiProvider; the concrete platform is web-specific and stays here
 *  when the shared renderer + generic PlatformProvider move to `packages/app` (Phase 2). */
export const AppPlatformProvider: FC<PropsWithChildren> = ({ children }) => (
  <PlatformProvider platform={browserPlatform}>{children}</PlatformProvider>
);
