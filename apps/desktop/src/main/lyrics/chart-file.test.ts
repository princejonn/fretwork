import { describe, expect, it } from "vitest";
import { buildChart } from "./__fixtures__/chart";
import {
  findSection,
  parseChartFile,
  sectionIndex,
  serializeChartFile,
} from "./chart-file";

describe("parseChartFile", () => {
  it("splits a chart into its sections, keeping body lines verbatim", () => {
    const file = parseChartFile(buildChart({ events: ['  0 = E "section Intro"'] }));

    expect(
      file.blocks.map((block) => (block.kind === "section" ? block.name : "raw")),
    ).toEqual(["Song", "SyncTrack", "Events", "ExpertSingle"]);
    // The file's trailing newline is a property of the file, not a raw block — so it round-trips
    // without gaining a blank line.
    expect(file.trailingNewline).toBe(true);
    expect(findSection(file, "SyncTrack")?.lines).toEqual([
      "  0 = TS 4",
      "  0 = B 120000",
    ]);
  });

  it("finds a section case-insensitively", () => {
    const file = parseChartFile(buildChart());

    expect(findSection(file, "synctrack")?.name).toBe("SyncTrack");
    expect(sectionIndex(file, "Events")).toBe(-1);
    expect(findSection(file, "Events")).toBeNull();
  });

  it("round-trips a chart unchanged", () => {
    const content = buildChart({ events: ['  0 = E "section Intro"'] });

    expect(serializeChartFile(parseChartFile(content))).toBe(content);
  });

  it("preserves CRLF line endings and a BOM", () => {
    const content = `﻿${buildChart({ eol: "\r\n" })}`;
    const file = parseChartFile(content);

    expect(file.eol).toBe("\r\n");
    expect(file.bom).toBe(true);
    expect(serializeChartFile(file)).toBe(content);
  });

  it("keeps lines outside a section as raw lines", () => {
    const file = parseChartFile("// a comment\n[Song]\n{\n  Resolution = 192\n}\n");

    expect(file.blocks[0]).toEqual({ kind: "raw", line: "// a comment" });
    expect(serializeChartFile(file)).toBe(
      "// a comment\n[Song]\n{\n  Resolution = 192\n}\n",
    );
  });

  it("keeps an unclosed section verbatim rather than swallowing the rest of the file", () => {
    const content = "[Song]\n{\n  Resolution = 192\n";
    const file = parseChartFile(content);

    expect(file.blocks.every((block) => block.kind === "raw")).toBe(true);
    expect(serializeChartFile(file)).toBe(content);
  });
});
