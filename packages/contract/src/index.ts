// @fretwork/contract — shared zod schemas + types for the proxy API.
//
// CONVENTION: schemas are defined in **camelCase** — our code always speaks
// camelCase. The wire is snake_case, but nothing hand-maps casing: pylon
// transforms request snake_case → camelCase and response camelCase → snake_case
// via middleware, and conduit does the same on the client. This contract is the
// single source of truth for both the proxy (validation) and the client (types).

export * from "./difficulties.js";
export * from "./flags.js";
export * from "./issues.js";
export * from "./pagination.js";
export * from "./sort.js";
export * from "./song-card-chart.js";
export * from "./search-request.js";
export * from "./search-response.js";
export * from "./song-charts.js";
export * from "./suggest.js";
export * from "./browse-response.js";
export * from "./setlist-response.js";
export * from "./chart-response.js";
export * from "./stats-response.js";
export * from "./config-response.js";
export * from "./library-resolve.js";
export * from "./lyrics-response.js";
