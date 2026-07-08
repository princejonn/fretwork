import type { RecentChart, RecentChartsResponse } from "@fretwork/contract";
import { InternalServerError } from "@lindorm/errors";
import { Chart, ChartAuthor } from "../../../proteus/postgres/entities/index.js";
import type { ServerHandler } from "../../../types/context.js";
import { recentChartsRequestSchema } from "../schemas/recent-charts-request.js";
import { loadSongCardData } from "../utils/song-card-data.js";

/**
 * `GET /v1/charts/recent` — the newest-updated charts ("what's new"). The Song is
 * loaded via a relation (`relations: ["song"]`) rather than a manual hydration
 * pass, and the author credits (+ official flag) come from the junction with its
 * `author` relation loaded — no queryBuilder needed.
 */
export const recentChartsHandler: ServerHandler<
  typeof recentChartsRequestSchema,
  RecentChartsResponse
> = async (ctx) => {
  const proteus = ctx.proteus;
  if (!proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { page, pageSize } = ctx.data;

  const { data: charts, ...pagination } = await proteus
    .repository(Chart)
    .findPaginated(
      {},
      { order: { modifiedAt: "DESC", id: "ASC" }, relations: ["song"], page, pageSize },
    );

  const chartIds = charts.map((chart) => chart.id);
  const links = chartIds.length
    ? await proteus
        .repository(ChartAuthor)
        .find({ chartId: { $in: chartIds } }, { relations: ["author"] })
    : [];

  const creditsByChart = new Map<
    string,
    Array<{ name: string; official: boolean; position: number }>
  >();
  for (const link of links) {
    const list = creditsByChart.get(link.chartId) ?? [];
    list.push({
      name: link.author.name,
      official: link.author.isOfficial,
      position: link.position,
    });
    creditsByChart.set(link.chartId, list);
  }

  const card = await loadSongCardData(
    proteus,
    charts.map((c) => c.song.id),
  );

  return {
    body: {
      ...pagination,
      data: charts.map((chart): RecentChart => {
        const credits = (creditsByChart.get(chart.id) ?? []).sort(
          (a, b) => a.position - b.position,
        );
        const song = chart.song;
        return {
          chartId: chart.id,
          downloadUrl: chart.downloadUrl,
          source: chart.source,
          modifiedAt: chart.modifiedAt.toISOString(),
          songId: song.id,
          songKey: song.songKey,
          name: chart.name ?? song.name,
          artist: chart.artist ?? song.artistCredit,
          artUrl: chart.artUrl ?? song.artUrl,
          authors: credits.map((credit) => credit.name).filter(Boolean),
          official: credits.some((credit) => credit.official),
          hasPreview: card.hasPreview.has(song.id),
          charts: card.chartsBySong.get(song.id) ?? [],
        };
      }),
    },
  };
};
