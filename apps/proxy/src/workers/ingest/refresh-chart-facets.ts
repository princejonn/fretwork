import type { IProteusSource } from "@lindorm/proteus";
import type { PoolClient } from "pg";

// Denormalise onto each Chart the facets the hot filters need — browse's required-settings filter +
// search's chart-fragment — so "covers ALL required instruments / difficulties / issue codes" is a
// GIN `@>` containment test and "by a required author" is a single indexed column, instead of EXISTS
// joins through the junctions. Set-based UPDATE…FROM (like refresh-counts): only charts with the
// related rows are touched; the rest keep their @Default ('{}' / null), which is correct for a chart
// with none. (DISTINCT on difficulty since a tier can be charted on several instruments.)
const REFRESH_STATEMENTS: readonly string[] = [
  `UPDATE "chart" t SET instrument_keys = c.keys
     FROM (SELECT ci.chart_id, array_agg(i.key ORDER BY i.key) AS keys
             FROM "chart_instrument" ci JOIN "instrument" i ON i.id = ci.instrument_id
             GROUP BY ci.chart_id) c
     WHERE c.chart_id = t.id`,
  `UPDATE "chart" t SET difficulty_keys = c.keys
     FROM (SELECT cd.chart_id, array_agg(DISTINCT d.key) AS keys
             FROM "chart_difficulty" cd JOIN "difficulty" d ON d.id = cd.difficulty_id
             GROUP BY cd.chart_id) c
     WHERE c.chart_id = t.id`,
  // Per-instrument `<instrument>:<tier>` pairs — lets browse's required filter test a tier ON a
  // specific instrument (guitar at expert), which the chart-level difficulty_keys can't express.
  `UPDATE "chart" t SET instrument_difficulty_keys = c.keys
     FROM (SELECT cd.chart_id, array_agg(DISTINCT i.key || ':' || d.key) AS keys
             FROM "chart_difficulty" cd
             JOIN "instrument" i ON i.id = cd.instrument_id
             JOIN "difficulty" d ON d.id = cd.difficulty_id
             GROUP BY cd.chart_id) c
     WHERE c.chart_id = t.id`,
  `UPDATE "chart" t SET issue_codes = c.codes
     FROM (SELECT chart_id, array_agg(DISTINCT code) AS codes
             FROM "chart_issue" GROUP BY chart_id) c
     WHERE c.chart_id = t.id`,
  `UPDATE "chart" t SET primary_author_id = c.author_id
     FROM (SELECT chart_id, author_id FROM "chart_author" WHERE position = 0) c
     WHERE c.chart_id = t.id`,
];

/**
 * Recompute the denormalized per-chart facets (`instrument_keys`, `difficulty_keys`,
 * `instrument_difficulty_keys`, `issue_codes`, `primary_author_id`) after a load, from the Chart*
 * junctions. A chart is immutable (a changed chart
 * gets a new md5 → new row), so a chart's facets are stable once written; each pass is idempotent for
 * existing charts and fills the freshly-loaded ones. They exist purely to turn the hot browse/search
 * filters into indexed GIN/column lookups. Doubles as the one-time backfill for existing charts.
 */
export const refreshChartFacets = async (source: IProteusSource): Promise<void> => {
  const client = await source.client<PoolClient>();
  try {
    for (const statement of REFRESH_STATEMENTS) {
      await client.query(statement);
    }
  } finally {
    client.release();
  }
};
