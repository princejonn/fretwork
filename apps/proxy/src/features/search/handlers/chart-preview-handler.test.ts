import { chartPreviewResponseSchema } from "@fretwork/contract";
import {
  createMockProteusSession,
  createMockRepository,
} from "@lindorm/proteus/mocks/vitest";
import { describe, expect, it, vi } from "vitest";
import {
  Chart,
  ChartDifficulty,
  ChartInstrument,
  Song,
} from "../../../proteus/postgres/entities/index.js";
import { chartRequestSchema } from "../schemas/chart-request.js";
import { chartPreviewHandler } from "./chart-preview-handler.js";

// The preview query resolves instrument/difficulty ids → keys via the shared lookup cache; stub it
// with a fixed id→key map so the test only has to feed the chart's own rows.
vi.mock("../queries/project-songs.js", async (orig) => ({
  ...(await orig<typeof import("../queries/project-songs.js")>()),
  loadLookups: vi.fn().mockResolvedValue({
    instrument: new Map([
      ["i_gtr", "guitar"],
      ["i_voc", "vocals"],
      ["i_drm", "drums"],
    ]),
    difficulty: new Map([
      ["d_exp", "expert"],
      ["d_hard", "hard"],
    ]),
  }),
}));

interface CtxOver {
  chart?: unknown;
  song?: unknown;
  instruments?: unknown[];
  difficulties?: unknown[];
  db?: null;
}

const makeCtx = async (over: CtxOver) => {
  const chartRepo = await createMockRepository();
  chartRepo.findOne.mockResolvedValue((over.chart ?? null) as never);
  const songRepo = await createMockRepository();
  songRepo.findOne.mockResolvedValue((over.song ?? null) as never);
  const ciRepo = await createMockRepository();
  ciRepo.find.mockResolvedValue((over.instruments ?? []) as never);
  const cdRepo = await createMockRepository();
  cdRepo.find.mockResolvedValue((over.difficulties ?? []) as never);
  const emptyRepo = await createMockRepository();

  const proteus = await createMockProteusSession();
  proteus.repository.mockImplementation((e: unknown) =>
    e === Chart
      ? chartRepo
      : e === Song
        ? songRepo
        : e === ChartInstrument
          ? ciRepo
          : e === ChartDifficulty
            ? cdRepo
            : emptyRepo,
  );
  return {
    data: chartRequestSchema.parse({ chartId: "cht_1" }),
    db: over.db === null ? undefined : proteus,
  } as never;
};

const CHART = {
  id: "cht_1",
  songId: "sng_1",
  downloadUrl: "https://files.enchor.us/x.sng",
};
const SONG = { name: "One", artistCredit: "Metallica", artUrl: "https://f/a.jpg" };

describe("chartPreviewHandler", () => {
  it("returns the .sng url + playable instruments (vocals excluded), difficulties E→M→H→X", async () => {
    const result = await chartPreviewHandler(
      await makeCtx({
        chart: CHART,
        song: SONG,
        instruments: [
          { chartId: "cht_1", instrumentId: "i_gtr" },
          { chartId: "cht_1", instrumentId: "i_voc" }, // vocals → dropped
          { chartId: "cht_1", instrumentId: "i_drm" },
        ],
        difficulties: [
          { chartId: "cht_1", instrumentId: "i_gtr", difficultyId: "d_exp" },
          { chartId: "cht_1", instrumentId: "i_gtr", difficultyId: "d_hard" },
          { chartId: "cht_1", instrumentId: "i_voc", difficultyId: "d_exp" },
          { chartId: "cht_1", instrumentId: "i_drm", difficultyId: "d_exp" },
        ],
      }),
    );

    expect(result?.body).toEqual({
      sngUrl: "https://files.enchor.us/x.sng",
      title: "One",
      subtitle: "Metallica",
      imageUrl: "https://f/a.jpg",
      instruments: [
        { instrument: "guitar", difficulties: ["hard", "expert"] },
        { instrument: "drums", difficulties: ["expert"] },
      ],
    });
    expect(chartPreviewResponseSchema.safeParse(result?.body).success).toBe(true);
  });

  it("404s when the chart is unknown", async () => {
    await expect(chartPreviewHandler(await makeCtx({ chart: null }))).rejects.toThrow(
      /not found/i,
    );
  });

  it("404s when the chart charts nothing playable (vocals only)", async () => {
    await expect(
      chartPreviewHandler(
        await makeCtx({
          chart: CHART,
          song: SONG,
          instruments: [{ chartId: "cht_1", instrumentId: "i_voc" }],
          difficulties: [
            { chartId: "cht_1", instrumentId: "i_voc", difficultyId: "d_exp" },
          ],
        }),
      ),
    ).rejects.toThrow(/not found/i);
  });

  it("throws when no proteus source is configured", async () => {
    await expect(chartPreviewHandler(await makeCtx({ db: null }))).rejects.toThrow(
      /proteus/i,
    );
  });
});
