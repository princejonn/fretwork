import { z } from "zod";
import { SubscriptionSubject } from "../../../proteus/postgres/entities/index.js";

/** `POST /subscriptions` — subscribe to a song / chart / author / setlist. */
export const subscribeRequestSchema = z.object({
  subjectType: z.enum(SubscriptionSubject),
  subjectId: z.string().min(1),
});
export type SubscribeRequest = z.infer<typeof subscribeRequestSchema>;
