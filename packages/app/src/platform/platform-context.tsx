import type { Platform } from "@fretwork/platform";
import { createContext, useContext, type FC, type PropsWithChildren } from "react";

const PlatformContext = createContext<Platform | null>(null);

/** Injects the host {@link Platform} (settings + auth, plus the optional download/library/fs
 *  capabilities) into the tree, so hooks resolve it via `usePlatform()`. Capability presence is the
 *  feature gate. A pure dependency-injection context (no state/functions — copy of `ApiClientProvider`),
 *  so the hook throws rather than exposing stubs; a test can inject a partial Platform to drive the
 *  gates. Moves into `packages/app` when the shared renderer lands (Phase 2). */
export const PlatformProvider: FC<PropsWithChildren<{ platform: Platform }>> = ({
  platform,
  children,
}) => <PlatformContext.Provider value={platform}>{children}</PlatformContext.Provider>;

export const usePlatform = (): Platform => {
  const platform = useContext(PlatformContext);
  if (!platform) throw new Error("usePlatform must be used within <PlatformProvider>");
  return platform;
};
