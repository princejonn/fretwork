import { z } from "zod";
import { SubscriptionSubject } from "../../../proteus/postgres/entities/index.js";

/** `DELETE /subscriptions/:subjectType/:subjectId` — remove a subscription. */
export const unsubscribeRequestSchema = z.object({
  subjectType: z.enum(SubscriptionSubject),
  subjectId: z.string().min(1),
});
export type UnsubscribeRequest = z.infer<typeof unsubscribeRequestSchema>;
