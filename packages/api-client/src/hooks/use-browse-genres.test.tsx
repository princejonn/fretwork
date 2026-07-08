import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "../api-client";
import { ApiClientProvider } from "../provider";
import { createQueryClient } from "../query-client";
import { useBrowseGenres } from "./use-browse-genres";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const renderBrowseGenres = () => {
  const client = createApiClient({ baseUrl: "http://localhost:53000" });
  const queryClient = createQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <ApiClientProvider client={client}>{children}</ApiClientProvider>
    </QueryClientProvider>
  );
  return renderHook(() => useBrowseGenres(), { wrapper });
};

describe("useBrowseGenres", () => {
  it("returns contract-shaped camelCase genres from the snake_case wire", async () => {
    // Wire body is snake_case (what pylon emits); the client must hand back camelCase, no mapping.
    server.use(
      http.get("http://localhost:53000/v1/genres", () =>
        HttpResponse.json({
          data: [
            { id: "gnr_1", name: "Metal", art_url: "https://files.enchor.us/abc.jpg" },
          ],
          total: 1,
          page: 1,
          page_size: 50,
          total_pages: 1,
          has_more: false,
        }),
      ),
    );

    const { result } = renderBrowseGenres();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual({
      data: [{ id: "gnr_1", name: "Metal", artUrl: "https://files.enchor.us/abc.jpg" }],
      total: 1,
      page: 1,
      pageSize: 50,
      totalPages: 1,
      hasMore: false,
    });
  });

  it("sends the opinionated-browse filter as snake_case CSV query params", async () => {
    let url: URL | undefined;
    server.use(
      http.get("http://localhost:53000/v1/genres", ({ request }) => {
        url = new URL(request.url);
        return HttpResponse.json({
          data: [],
          total: 0,
          page: 1,
          page_size: 50,
          total_pages: 0,
          has_more: false,
        });
      }),
    );

    const client = createApiClient({ baseUrl: "http://localhost:53000" });
    const queryClient = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <ApiClientProvider client={client}>{children}</ApiClientProvider>
      </QueryClientProvider>
    );
    const { result } = renderHook(
      () =>
        useBrowseGenres({
          requiredInstruments: ["guitar", "drums"],
          requiredAuthors: ["aut_1"],
        }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // conduit snake-cases outgoing query keys; the CSV lists ride verbatim.
    expect(url?.searchParams.get("required_instruments")).toBe("guitar,drums");
    expect(url?.searchParams.get("required_authors")).toBe("aut_1");
  });
});
