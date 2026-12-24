import { createMiddleware } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { lobbies } from "../schema";
import { lobbyCodeSchema } from "../validators";
import { authMiddleware } from "./auth-middleware";
import { requireLobbyMember } from "./lobby-member";

/** Finds the lobby from `data.code` and passes it on as `context.lobby`. */
const lobbyMiddleware = createMiddleware({ type: "function" })
  .middleware([authMiddleware])
  // Runs before the function's own validator, so only check the code here and
  // leave the other fields in place for it.
  .inputValidator((data: { code: string }) => ({
    ...data,
    code: lobbyCodeSchema.parse(data?.code),
  }))
  .server(async ({ next, data }) => {
    const lobby = await db.query.lobbies.findFirst({
      where: eq(lobbies.code, data.code),
    });
    if (!lobby) throw new Error("Lobby not found");

    return next({ context: { lobby } });
  });

/** Only lets the lobby's host through. */
export const hostMiddleware = createMiddleware({ type: "function" })
  .middleware([lobbyMiddleware])
  .server(async ({ next, context }) => {
    if (context.lobby.hostId !== context.user.id)
      throw new Error("Only the host can do that");

    return next();
  });

/** Only lets active players in the lobby through. */
export const lobbyMemberMiddleware = createMiddleware({ type: "function" })
  .middleware([lobbyMiddleware])
  .server(async ({ next, context }) => {
    await requireLobbyMember(context.lobby.id, context.user.id);

    return next();
  });
