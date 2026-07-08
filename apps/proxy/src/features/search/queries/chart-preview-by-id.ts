import { orderDifficulties, type ChartPreviewResponse } from "@fretwork/contract";
import type { IProteusSession } from "@lindorm/proteus";
import {
  Chart,
  ChartDifficulty,
  ChartInstrument,
  Song,
} from "../../../proteus/postgres/entities/index.js";
import { loadLookups } from "./project-songs.js";

// Instruments the chart-preview renderer can't draw a highway for → excluded from the playable set.
// (Our instrument keys otherwise match the renderer's supported set 1:1.)
const UNPLAYABLE_INSTRUMENTS = new Set(["vocals"]);

/** The lean chart-preview payload for one chart — the `.sng` URL to render + song title/art + the
 *  playable instruments (with their charted difficulty tiers). null when the chart is unknown or
 *  charts nothing the renderer supports. The client picks WHICH instrument/difficulty to render from
 *  the user's settings priority. */
export const chartPreviewById = async (
  source: IProteusSession,
  id: string,
): Promise<ChartPreviewResponse | null> => {
  const chart = await source.repository(Chart).findOne({ id });
  if (!chart) return null;

  const [song, lk, chartInstruments, chartDifficulties] = await Promise.all([
    source.repository(Song).findOne({ id: chart.songId }),
    loadLookups(source),
    source.repository(ChartInstrument).find({ chartId: id }),
    source.repository(ChartDifficulty).find({ chartId: id }),
  ]);
  if (!song) return null;

  // instrumentId → charted difficulty keys (canonical E→M→H→X order).
  const tiersByInstrument = new Map<string, string[]>();
  for (const cd of chartDifficulties) {
    const diff = lk.difficulty.get(cd.difficultyId);
    if (!diff) continue;
    const arr = tiersByInstrument.get(cd.instrumentId) ?? [];
    arr.push(diff);
    tiersByInstrument.set(cd.instrumentId, arr);
  }

  const instruments = chartInstruments
    .map((ci) => ({
      instrument: lk.instrument.get(ci.instrumentId) ?? null,
      difficulties: orderDifficulties(tiersByInstrument.get(ci.instrumentId) ?? []),
    }))
    .filter(
      (i): i is { instrument: string; difficulties: string[] } =>
        i.instrument != null &&
        !UNPLAYABLE_INSTRUMENTS.has(i.instrument) &&
        i.difficulties.length > 0,
    );

  if (instruments.length === 0) return null;

  return {
    sngUrl: chart.downloadUrl,
    title: song.name,
    subtitle: song.artistCredit,
    imageUrl: song.artUrl,
    instruments,
  };
};
