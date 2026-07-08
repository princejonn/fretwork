import { createContext, useContext, type FC, type PropsWithChildren } from "react";
import type { ApiClient } from "./api-client";

const ApiClientContext = createContext<ApiClient | null>(null);

/** Injects the api client into the tree so hooks resolve it via context (testable — swap the client
 *  in tests). Sits under the app's QueryClientProvider. A pure dependency-injection context (no
 *  state/functions), so the hook throws rather than exposing rejecting stubs. */
export const ApiClientProvider: FC<PropsWithChildren<{ client: ApiClient }>> = ({
  client,
  children,
}) => <ApiClientContext.Provider value={client}>{children}</ApiClientContext.Provider>;

export const useApiClient = (): ApiClient => {
  const client = useContext(ApiClientContext);
  if (!client) throw new Error("useApiClient must be used within <ApiClientProvider>");
  return client;
};
