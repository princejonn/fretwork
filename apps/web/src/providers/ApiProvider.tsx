import { ApiClientProvider, createApiClient } from "@fretwork/api-client";
import type { FC, PropsWithChildren } from "react";
import { API_BASE_URL } from "../config";

// Base = the proxy host; endpoints carry their own version. Config-driven CORS on the proxy lets the
// browser call it cross-origin (dev) or from the deployed origin (prod).
const apiClient = createApiClient({ baseUrl: API_BASE_URL });

/** Self-contained api-client provider (children-only, for CombineProviders). */
export const ApiProvider: FC<PropsWithChildren> = ({ children }) => (
  <ApiClientProvider client={apiClient}>{children}</ApiClientProvider>
);
