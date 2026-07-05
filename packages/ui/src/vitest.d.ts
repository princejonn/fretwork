// Extend vitest's `expect` with jest-dom matchers (toBeInTheDocument, toHaveAttribute, …) for tsc.
// The runtime registration lives in vitest.setup.ts; this makes the types visible during typecheck.
import "@testing-library/jest-dom/vitest";
