import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { logger } from "../../../logger/index.js";
import { source } from "../../../proteus/postgres/source.js";
import { seedLookups } from "../seed-lookups.js";
import { loadCharts } from "../loader.js";
import { refreshCounts } from "../refresh-counts.js";
import { matchSetlistSongs } from "../setlist/match-setlist-songs.js";
import { seedSetlists } from "../setlist/seed-setlists.js";
import { toChartInput, type ChartInput, type EnchorRow } from "../transform.js";

// One-off load from the raw capture dir into Postgres (transform + load phases).
// Needs a synchronized schema + seeded lookups, so run against a fresh DB with:
//   POSTGRES__SYNCHRONIZE=true npm run -w @fretwork/proxy scan:load

const DIR = process.env.INGEST__RAW_DIR
  ? join(process.env.INGEST__RAW_DIR, "api.enchor.us", "search-advanced")
  : "data/raw/api.enchor.us/search-advanced";

// Dedupe raw rows by chartId (captures include enchor's page-boundary dups).
const byChartId = new Map<number, EnchorRow>();
for (const file of readdirSync(DIR)) {
  const captured = JSON.parse(readFileSync(join(DIR, file), "utf8")) as {
    response: { data: { data: EnchorRow[] } };
  };
  for (const row of captured.response.data.data) byChartId.set(row.chartId, row);
}

const inputs: ChartInput[] = [];
let skipped = 0;
for (const row of byChartId.values()) {
  const input = toChartInput(row);
  if (input) inputs.push(input);
  else skipped += 1;
}
logger.info("transformed", { rawCharts: byChartId.size, charts: inputs.length, skipped });

await source.connect();
await source.setup();
await seedLookups(source);
await seedSetlists(source); // setlists before charts (the chart->setlist link needs them)
const startedAt = Date.now();
const result = await loadCharts(source, inputs);
await refreshCounts(source);
const match = await matchSetlistSongs(source); // resolve setlist membership to songs
logger.info("loaded", {
  ...result,
  setlistSongsMatched: `${match.matched}/${match.total}`,
  seconds: Math.round((Date.now() - startedAt) / 1000),
});
process.exit(0);
