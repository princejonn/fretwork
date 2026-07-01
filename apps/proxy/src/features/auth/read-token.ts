import { SESSION_COOKIE } from "./session.js";
import type { ServerHttpContext } from "../../types/context.js";

/**
 * The session token presented on a request: `Authorization: Bearer <token>`
 * (Electron/native) or the `fret_session` cookie (web). Header wins.
 */
export const readSessionToken = async (
  ctx: ServerHttpContext,
): Promise<string | null> => {
  const header = ctx.get("authorization");
  if (header && header.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim() || null;
  }
  return (await ctx.cookies.get(SESSION_COOKIE)) ?? null;
};
