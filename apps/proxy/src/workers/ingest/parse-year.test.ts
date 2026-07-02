import { describe, expect, it } from "vitest";
import { parseYear } from "./parse-year.js";

describe("parseYear", () => {
  it("parses a plausible 4-digit year", () => {
    expect(parseYear("1988")).toBe(1988);
    expect(parseYear("2024")).toBe(2024);
  });

  it("keeps the plausible-range boundaries (1900–2100)", () => {
    expect(parseYear("1900")).toBe(1900);
    expect(parseYear("2100")).toBe(2100);
  });

  it("clamps implausible sentinel/joke years to null", () => {
    for (const junk of ["9999", "6969", "5555", "1899", "2101", "0000"]) {
      expect(parseYear(junk)).toBeNull();
    }
  });

  it("rejects non-4-digit / non-numeric / empty input", () => {
    for (const bad of ["199", "1994-1995", "?", "", null, undefined]) {
      expect(parseYear(bad)).toBeNull();
    }
  });
});
