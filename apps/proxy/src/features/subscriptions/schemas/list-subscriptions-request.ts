import { z } from "zod";
import { SubscriptionSubject } from "../../../proteus/postgres/entities/index.js";
import { page, pageSize } from "../../browse/schemas/list-params.js";

/** `GET /subscriptions?type=` — the user's subscriptions, optionally one type. */
export const listSubscriptionsRequestSchema = z.object({
  type: z.enum(SubscriptionSubject).optional(),
  page,
  pageSize,
});
export type ListSubscriptionsRequest = z.infer<typeof listSubscriptionsRequestSchema>;
