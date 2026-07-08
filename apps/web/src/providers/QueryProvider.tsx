import { createQueryClient } from "@fretwork/api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import type { FC, PropsWithChildren } from "react";

// One tuned QueryClient for the app's lifetime.
const queryClient = createQueryClient();

/** Self-contained TanStack Query provider (children-only, for CombineProviders). */
export const QueryProvider: FC<PropsWithChildren> = ({ children }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);
