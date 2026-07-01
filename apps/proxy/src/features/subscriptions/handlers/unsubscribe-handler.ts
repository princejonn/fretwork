import { NotFoundError } from "@lindorm/errors";
import { UserSubscription } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../../auth/session-middleware.js";
import { unsubscribeRequestSchema } from "../schemas/unsubscribe-request.js";
import type { ServerHandler } from "../../../types/context.js";

/** `DELETE /subscriptions/:subjectType/:subjectId` — remove the user's subscription. */
export const unsubscribeHandler: ServerHandler<
  typeof unsubscribeRequestSchema,
  { ok: true }
> = async (ctx) => {
  const { user } = getAuth(ctx);
  const { subjectType, subjectId } = ctx.data;
  const repo = ctx.proteus!.repository(UserSubscription);

  const existing = await repo.findOne({ userId: user.id, subjectType, subjectId });
  if (!existing) {
    throw new NotFoundError("Not subscribed", {
      code: "not_subscribed",
      data: { subjectType, subjectId },
    });
  }

  await repo.delete({ id: existing.id });
  return { body: { ok: true } };
};
