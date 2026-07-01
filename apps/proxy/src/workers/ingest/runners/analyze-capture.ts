import {
  detectVariant,
  isDegenerateSongKey,
  normalizeAuthorName,
  songKey,
  splitAuthors,
  type VariantKey,
} from "@fretwork/core";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Offline-tuning pass (docs/21 Phase 2): run the @fretwork/core derivations over
// the captured raw rows to validate grouping granularity + entity counts before
// any table exists. Reads the raw-capture dir; hits the network zero times.
// Run with: npm run -w @fretwork/proxy analyze:capture

const DIR = process.env.INGEST__RAW_DIR
  ? join(process.env.INGEST__RAW_DIR, "api.enchor.us", "search-advanced")
  : "data/raw/api.enchor.us/search-advanced";

type Row = {
  chartId: number;
  name: string | null;
  artist: string | null;
  // Enchor's raw key for the author credit(s). We keep enchor's `charter` name only
  // at this read boundary and translate to our `author` concept (via splitAuthors)
  // — see the EnchorRow doc in transform.ts. Don't rename: must match enchor's key.
  charter: string | null;
};

// 1. Load every captured page and dedupe rows by chartId (raw includes enchor's
//    boundary-duplicate rows).
const byChartId = new Map<number, Row>();
let rawRowCount = 0;
for (const file of readdirSync(DIR)) {
  const captured = JSON.parse(readFileSync(join(DIR, file), "utf8")) as {
    response: { data: { data: Row[] } };
  };
  for (const row of captured.response.data.data) {
    rawRowCount += 1;
    byChartId.set(row.chartId, row);
  }
}
const rows = [...byChartId.values()];

// 2. Songs — distinct songKey, and charts per song. Charts whose key carries no
//    identity (symbol-only title) are ignored, the way ingest will skip them.
const songCharts = new Map<string, number>();
let ignoredDegenerate = 0;
for (const row of rows) {
  const key = songKey(row.artist, row.name);
  if (isDegenerateSongKey(key)) {
    ignoredDegenerate += 1;
    continue;
  }
  songCharts.set(key, (songCharts.get(key) ?? 0) + 1);
}
const songsBySize = [...songCharts.entries()].sort((a, b) => b[1] - a[1]);

// 3. Authors — distinct raw strings vs split+normalized.
const rawAuthorStrings = new Set<string>();
const authors = new Map<string, string>(); // normalized key → a display name
for (const row of rows) {
  if (row.charter) rawAuthorStrings.add(row.charter);
  for (const name of splitAuthors(row.charter)) {
    authors.set(normalizeAuthorName(name), name);
  }
}

// 4. Variants.
const variants = new Map<VariantKey, number>();
for (const row of rows) {
  const variant = detectVariant(row.name);
  variants.set(variant, (variants.get(variant) ?? 0) + 1);
}

const pct = (n: number): string => `${((100 * n) / rows.length).toFixed(1)}%`;

const groupedCharts = rows.length - ignoredDegenerate;

console.log(`\n=== raw-capture analysis (${DIR}) ===`);
console.log(`raw rows (incl. boundary dups): ${rawRowCount}`);
console.log(`unique charts (by chartId):     ${rows.length}`);
console.log(`ignored (degenerate songKey):   ${ignoredDegenerate}`);
console.log("");
console.log(`SONGS (distinct songKey):       ${songCharts.size}`);
console.log(
  `  charts / song: avg ${(groupedCharts / songCharts.size).toFixed(2)}, max ${songsBySize[0][1]}`,
);
console.log("  biggest songs:");
for (const [key, count] of songsBySize.slice(0, 8))
  console.log(`    ${count.toString().padStart(4)}  ${key}`);
console.log(
  `  Metallica|masterofpuppets → ${songCharts.get(songKey("Metallica", "Master of Puppets")) ?? 0} charts`,
);
console.log("");
console.log(
  `AUTHORS: ${rawAuthorStrings.size} raw strings → ${authors.size} after split+normalize`,
);
console.log("");
console.log("VARIANTS:");
for (const [variant, count] of [...variants.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${variant.padEnd(10)} ${count.toString().padStart(6)}  ${pct(count)}`);
}
console.log("");
