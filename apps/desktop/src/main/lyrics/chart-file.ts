/**
 * A `.chart` is a flat list of `[Section]` blocks, each a `{ … }` body of `<tick> = <event>` lines. We
 * parse only that structure — a block's body lines are kept VERBATIM, so any section we don't touch
 * round-trips unchanged. Anything outside a block (comments, blank lines) survives as a raw line.
 */

export interface ChartSectionBlock {
  kind: "section";
  name: string;
  /** Body lines, verbatim (without the braces). */
  lines: string[];
}

export interface ChartRawBlock {
  kind: "raw";
  line: string;
}

export type ChartBlock = ChartSectionBlock | ChartRawBlock;

export interface ChartFile {
  blocks: ChartBlock[];
  /** The file's line ending — preserved on write (Clone Hero charts are commonly CRLF). */
  eol: string;
  bom: boolean;
  trailingNewline: boolean;
}

const SECTION_HEADER = /^\[(.+)]$/;

/** `<tick> = <event>` — the shape of every line inside a section body. */
export const CHART_EVENT_LINE = /^\s*(\d+)\s*=\s*(.*\S)\s*$/;

export const parseChartFile = (content: string): ChartFile => {
  const bom = content.startsWith("﻿");
  const body = bom ? content.slice(1) : content;
  const eol = body.includes("\r\n") ? "\r\n" : "\n";
  const trailingNewline = /\r?\n$/.test(body);

  const raw = body.split(/\r?\n/);
  if (trailingNewline) raw.pop();

  const blocks: ChartBlock[] = [];
  let i = 0;

  while (i < raw.length) {
    const header = SECTION_HEADER.exec(raw[i].trim());
    if (header) {
      // The header owns the next `{ … }` block — skipping blank lines between the two.
      let open = i + 1;
      while (open < raw.length && raw[open].trim() === "") open++;

      if (open < raw.length && raw[open].trim() === "{") {
        const lines: string[] = [];
        let close = open + 1;
        while (close < raw.length && raw[close].trim() !== "}") lines.push(raw[close++]);

        if (close < raw.length) {
          blocks.push({ kind: "section", name: header[1], lines });
          i = close + 1;
          continue;
        }
      }
    }

    // Not a well-formed section (or a stray line) — keep it exactly as it was.
    blocks.push({ kind: "raw", line: raw[i] });
    i++;
  }

  return { blocks, eol, bom, trailingNewline };
};

export const serializeChartFile = (file: ChartFile): string => {
  const out: string[] = [];

  for (const block of file.blocks) {
    if (block.kind === "raw") out.push(block.line);
    else out.push(`[${block.name}]`, "{", ...block.lines, "}");
  }

  return (
    (file.bom ? "﻿" : "") + out.join(file.eol) + (file.trailingNewline ? file.eol : "")
  );
};

/** Index of the named section (case-insensitive), or -1. */
export const sectionIndex = (file: ChartFile, name: string): number =>
  file.blocks.findIndex(
    (block) =>
      block.kind === "section" && block.name.toLowerCase() === name.toLowerCase(),
  );

export const findSection = (file: ChartFile, name: string): ChartSectionBlock | null => {
  const index = sectionIndex(file, name);
  return index === -1 ? null : (file.blocks[index] as ChartSectionBlock);
};
