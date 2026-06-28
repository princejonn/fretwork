// @fretwork/contract — shared zod schemas + types for the proxy API.
//
// CONVENTION: schemas are defined in **camelCase** — our code always speaks
// camelCase. The wire is snake_case, but nothing hand-maps casing: pylon
// transforms request snake_case → camelCase and response camelCase → snake_case
// via middleware, and conduit does the same on the client. So this contract is the
// single camelCase source of truth for both the proxy (validation) and the client
// (types); the snake_case wire is purely an edge transform.
//
// Placeholder for the skeleton; the real request/response schema (the song-grouped
// POST /search envelope) lands with the search feature.

/** Package marker — replaced by the real schema exports. */
export const CONTRACT_VERSION = "0.0.0";
