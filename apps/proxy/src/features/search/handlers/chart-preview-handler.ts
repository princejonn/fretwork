import type { ChartPreviewResponse } from "@fretwork/contract";
import { InternalServerError, NotFoundError } from "@lindorm/errors";
import type { ServerHandler } from "../../../types/context.js";
import { chartPreviewById } from "../queries/chart-preview-by-id.js";
import { chartRequestSchema } from "../schemas/chart-request.js";

/** `GET /v1/charts/:chartId/preview` — the lean payload the chart-preview player needs (the `.sng`
 *  URL + song title/art + playable instruments); 404 when the chart is unknown or charts nothing the
 *  renderer supports. */
export const chartPreviewHandler: ServerHandler<
  typeof chartRequestSchema,
  ChartPreviewResponse
> = async (ctx) => {
  if (!ctx.proteus)
    throw new InternalServerError("Proteus source not configured", {
      code: "proteus_not_configured",
    });

  const { chartId } = ctx.data;
  const preview = await chartPreviewById(ctx.proteus, chartId);
  if (!preview) {
    throw new NotFoundError("Chart preview not found", {
      code: "chart_preview_not_found",
      data: { chartId },
    });
  }

  return { body: preview };
};
