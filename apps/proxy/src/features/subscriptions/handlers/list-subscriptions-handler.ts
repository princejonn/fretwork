import {
  UserSubscription,
  type SubscriptionSubject,
} from "../../../proteus/postgres/entities/index.js";
import { getAuth } from "../../auth/session-middleware.js";
import { listSubscriptionsRequestSchema } from "../schemas/list-subscriptions-request.js";
import type { ServerHandler } from "../../../types/context.js";

type SubscriptionItem = {
  id: string;
  subjectType: SubscriptionSubject;
  subjectId: string;
  subscribedAt: Date;
};

type SubscriptionsResponse = {
  data: SubscriptionItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
};

/**
 * `GET /subscriptions?type=` — the user's subscriptions (all, or one subject
 * type), newest first. Returns the subject references; the client hydrates each
 * type via its own endpoint (e.g. a `chart` sub → GET the chart to re-download).
 * Per-type rich hydration can be added here once the client's needs are known.
 */
export const listSubscriptionsHandler: ServerHandler<
  typeof listSubscriptionsRequestSchema,
  SubscriptionsResponse
> = async (ctx) => {
  const { user } = getAuth(ctx);
  const { type, page, pageSize } = ctx.data;

  const criteria = type ? { userId: user.id, subjectType: type } : { userId: user.id };

  const { data, ...pagination } = await ctx
    .proteus!.repository(UserSubscription)
    .findPaginated(criteria, { order: { createdAt: "DESC" }, page, pageSize });

  return {
    body: {
      ...pagination,
      data: data.map((s) => ({
        id: s.id,
        subjectType: s.subjectType,
        subjectId: s.subjectId,
        subscribedAt: s.createdAt,
      })),
    },
  };
};
