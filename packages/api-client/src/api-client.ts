import {
  Conduit,
  conduitChangeRequestBodyMiddleware,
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
 * The proxy API client: a conduit whose shipped case middleware bridges the wire ↔ contract casing,
 * so callers send camelCase (query + body) and get camelCase (contract-shaped) data — no hand-mapping
 * anywhere. The wire is snake_case; outgoing query + body are snake-cased and incoming data is
 * camel-cased entirely by conduit's own middleware. Uses axios's fetch adapter (browser-safe).
 */
export const createApiClient = ({ baseUrl }: ApiClientOptions): ApiClient =>
  new Conduit({
    baseURL: baseUrl,
    adapter: "fetch",
    timeout: 15_000,
    retryOptions: { maxAttempts: 2, strategy: "exponential" },
    middleware: [
      conduitChangeRequestQueryMiddleware("snake"),
      conduitChangeRequestBodyMiddleware("snake"),
      conduitChangeResponseDataMiddleware("camel"),
    ],
  });
