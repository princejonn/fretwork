import { ingestConfig } from "../ingest-config.js";
import { decodeRotation } from "../festival/decode-rotation.js";
import { decodeSparkTrack } from "../festival/decode-spark-track.js";
import { readCapture } from "../festival/read-capture.js";

// Offline shape/count check of the captured Festival feeds — decode Epic's
// spark-tracks catalog and derive the FNFestival "free today" rotation, before
// build-festival writes setlists. Reads data/raw only; zero network.
//   npx tsx src/workers/ingest/runners/analyze-festival.ts
const { ingest, festival } = ingestConfig;

const spark = readCapture(ingest.rawDir, festival.sparkUrl) as Record<string, unknown>;
const catalog = Object.entries(spark)
  .map(([id, entry]) => decodeSparkTrack(id, entry))
  .filter((t) => t != null);
const epic = catalog.filter((t) => t.isEpicOriginal).length;

console.log(`\n=== Festival catalog (${festival.sparkUrl}) ===`);
console.log(`tracks:          ${catalog.length}`);
console.log(`  licensed:      ${catalog.length - epic}`);
console.log(`  epic originals: ${epic}`);
console.log("sample:");
for (const t of catalog.filter((t) => !t.isEpicOriginal).slice(0, 5))
  console.log(`  ${t.title} — ${t.artist}`);

const rotation = decodeRotation(readCapture(ingest.rawDir, festival.mirrorUrl));
console.log(`\n=== Festival rotation (${festival.mirrorUrl}) ===`);
console.log(`free today (${rotation.date ?? "?"}): ${rotation.tracks.length}`);
for (const t of rotation.tracks.slice(0, 6)) console.log(`  ${t.title} — ${t.artist}`);
console.log("");
