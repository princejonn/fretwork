import { QueryClient } from "@tanstack/react-query";

/** A QueryClient tuned for a browse-heavy read app: catalog data is stable, so cache generously
 *  and don't refetch on focus. One per app instance. */
export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
