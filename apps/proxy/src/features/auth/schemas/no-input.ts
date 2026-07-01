import { z } from "zod";

/** Endpoints with no request input; identity comes from the session token. */
export const noInputSchema = z.object({});
export type NoInput = z.infer<typeof noInputSchema>;
