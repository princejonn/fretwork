import {
  Conduit,
  conduitChangeRequestQueryMiddleware,
  conduitChangeResponseDataMiddleware,
  type IConduit,
} from "@lindorm/conduit";

export type ApiClient = IConduit;

export interface ApiClientOptions {
  /** Base URL for the proxy API, e.g. "/v1" (same-origin) or a full URL. */
  baseUrl: string;
}

/**
 * The proxy API client: a conduit whose middleware bridges the wire ↔ contract casing, so callers
 * get camelCase (contract-shaped) data and send camelCase query params — no hand-mapping anywhere.
 * The wire is snake_case; `changeResponseData("camel")` + `changeRequestQuery("snake")` are the only
 * translation, and they live here (not in components). Uses axios's fetch adapter (browser-safe).
 */
export const createApiClient = ({ baseUrl }: ApiClientOptions): ApiClient =>
  new Conduit({
    baseURL: baseUrl,
    adapter: "fetch",
    timeout: 15_000,
    retryOptions: { maxAttempts: 2, strategy: "exponential" },
    middleware: [
      conduitChangeRequestQueryMiddleware("snake"),
      conduitChangeResponseDataMiddleware("camel"),
    ],
  });
