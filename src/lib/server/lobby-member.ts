import { and, eq } from "drizzle-orm";
import { db } from "../db";
import { lobbyPlayers } from "../schema";

// Kept out of lobby-middleware.ts: the browser loads that file, and exporting
// this from there would pull the database driver in with it.

/** Throws unless the user is in the lobby. Kicked players don't count. */
export async function requireLobbyMember(lobbyId: string, userId: string) {
  const player = await db.query.lobbyPlayers.findFirst({
    where: and(
      eq(lobbyPlayers.lobbyId, lobbyId),
      eq(lobbyPlayers.userId, userId),
      eq(lobbyPlayers.status, "active"),
    ),
  });
  if (!player) throw new Error("You're not in this lobby");
}
