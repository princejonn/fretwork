import { NotFoundError } from "@lindorm/errors";
import { UserSubscription } from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../../auth/session-middleware.js";
import { subjectExists } from "../subject-registry.js";
import { subscribeRequestSchema } from "../schemas/subscribe-request.js";
import type { ServerHandler } from "../../../types/context.js";

/**
 * `POST /subscriptions` — subscribe the user to a subject (song/chart/author/
 * setlist). Idempotent: an existing subscription is a no-op (`subscribed: false`).
 * 404 if the subject doesn't exist.
 */
export const subscribeHandler: ServerHandler<
  typeof subscribeRequestSchema,
  { ok: true; subscribed: boolean }
> = async (ctx) => {
  const { user } = getAuth(ctx);
  const { subjectType, subjectId } = ctx.data;
  const proteus = ctx.proteus!;

  if (!(await subjectExists(proteus, subjectType, subjectId))) {
    throw new NotFoundError("Subject not found", {
      code: "subject_not_found",
      data: { subjectType, subjectId },
    });
  }

  const repo = proteus.repository(UserSubscription);
  const existing = await repo.findOne({ userId: user.id, subjectType, subjectId });
  if (existing) return { body: { ok: true, subscribed: false } };

  await repo.save(repo.create({ userId: user.id, subjectType, subjectId }));
  return { body: { ok: true, subscribed: true } };
};
