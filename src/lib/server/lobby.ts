import { createServerFn } from "@tanstack/react-start";
import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { broadcastLobbyChanged } from "../lobby-channel";
import { lobbies, lobbyPlayers } from "../schema";
import {
  assignTeamSchema,
  lobbyCodeSchema,
  lobbyPlayerSchema,
  lobbySettingsSchema,
  setTeamSchema,
  updateSettingsSchema,
} from "../validators";
import { authMiddleware } from "./auth-middleware";
import { hostMiddleware, lobbyMemberMiddleware } from "./lobby-middleware";

export const createLobby = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator(lobbySettingsSchema)
  .handler(async ({ data, context }) => {
    const id = crypto.randomUUID();
    const code = Array.from(crypto.getRandomValues(new Uint8Array(6)))
      .map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32])
      .join("");

    await db.insert(lobbies).values({
      id,
      code,
      hostId: context.user.id,
      settings: data,
      createdAt: new Date(),
    });

    return { code };
  });

export const joinAndGetLobby = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator(lobbyCodeSchema)
  .handler(async ({ data: code, context }) => {
    const lobby = await db.query.lobbies.findFirst({
      where: eq(lobbies.code, code),
    });
    if (!lobby) throw new Error("Lobby not found");

    if (lobby.status === "waiting") {
      const existing = await db.query.lobbyPlayers.findFirst({
        where: and(
          eq(lobbyPlayers.lobbyId, lobby.id),
          eq(lobbyPlayers.userId, context.user.id),
        ),
      });

      if (existing?.status === "kicked") {
        throw new Error("You have been kicked from this lobby");
      }

      if (!existing) {
        await db.insert(lobbyPlayers).values({
          id: crypto.randomUUID(),
          lobbyId: lobby.id,
          userId: context.user.id,
          teamNumber: null,
          joinedAt: new Date(),
        });
        await broadcastLobbyChanged(lobby.id);
      }
    }

    const full = await db.query.lobbies.findFirst({
      where: eq(lobbies.code, code),
      with: {
        players: {
          where: eq(lobbyPlayers.status, "active"),
          with: { user: { columns: { id: true, name: true } } },
          orderBy: (p, { asc }) => asc(p.joinedAt),
        },
      },
    });

    return {
      lobby: full!,
      currentUserId: context.user.id,
      hostId: lobby.hostId,
    };
  });

export const setTeam = createServerFn({ method: "POST" })
  .middleware([lobbyMemberMiddleware])
  .inputValidator(setTeamSchema)
  .handler(async ({ data, context }) => {
    const { lobby } = context;

    await db
      .update(lobbyPlayers)
      .set({ teamNumber: data.teamNumber })
      .where(
        and(
          eq(lobbyPlayers.lobbyId, lobby.id),
          eq(lobbyPlayers.userId, context.user.id),
        ),
      );

    await broadcastLobbyChanged(lobby.id);
  });

export const assignTeam = createServerFn({ method: "POST" })
  .middleware([hostMiddleware])
  .inputValidator(assignTeamSchema)
  .handler(async ({ data, context }) => {
    const { lobby } = context;

    await db
      .update(lobbyPlayers)
      .set({ teamNumber: data.teamNumber })
      .where(
        and(
          eq(lobbyPlayers.lobbyId, lobby.id),
          eq(lobbyPlayers.userId, data.userId),
        ),
      );

    await broadcastLobbyChanged(lobby.id);
  });

export const kickPlayer = createServerFn({ method: "POST" })
  .middleware([hostMiddleware])
  .inputValidator(lobbyPlayerSchema)
  .handler(async ({ data, context }) => {
    if (context.user.id === data.userId)
      throw new Error("Cannot kick yourself");

    const { lobby } = context;

    await db
      .update(lobbyPlayers)
      .set({ status: "kicked" })
      .where(
        and(
          eq(lobbyPlayers.lobbyId, lobby.id),
          eq(lobbyPlayers.userId, data.userId),
        ),
      );

    await broadcastLobbyChanged(lobby.id);
  });

export const leaveLobby = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .inputValidator(lobbyCodeSchema)
  .handler(async ({ data: code, context }) => {
    const lobby = await db.query.lobbies.findFirst({
      where: eq(lobbies.code, code),
    });
    if (!lobby) return;

    await db
      .delete(lobbyPlayers)
      .where(
        and(
          eq(lobbyPlayers.lobbyId, lobby.id),
          eq(lobbyPlayers.userId, context.user.id),
        ),
      );

    await broadcastLobbyChanged(lobby.id);
  });

export const updateLobbySettings = createServerFn({ method: "POST" })
  .middleware([hostMiddleware])
  .inputValidator(updateSettingsSchema)
  .handler(async ({ data, context }) => {
    const { lobby } = context;

    console.log("Updating settings to", data.settings);

    if (data.settings.teamAssignment === "random") {
      console.log("running");
      await db
        .update(lobbyPlayers)
        .set({ teamNumber: null })
        .where(eq(lobbyPlayers.lobbyId, lobby.id));
    }
    await db
      .update(lobbies)
      .set({ settings: data.settings })
      .where(eq(lobbies.code, data.code));

    await broadcastLobbyChanged(lobby.id);
  });

export const getKickedPlayers = createServerFn({ method: "GET" })
  .middleware([hostMiddleware])
  .handler(async ({ context }) => {
    const { lobby } = context;

    const kicked = await db.query.lobbyPlayers.findMany({
      where: and(
        eq(lobbyPlayers.lobbyId, lobby.id),
        eq(lobbyPlayers.status, "kicked"),
      ),
      with: { user: { columns: { id: true, name: true } } },
    });

    return kicked;
  });

export const unkickPlayer = createServerFn({ method: "POST" })
  .middleware([hostMiddleware])
  .inputValidator(lobbyPlayerSchema)
  .handler(async ({ data, context }) => {
    const { lobby } = context;

    await db
      .update(lobbyPlayers)
      .set({ status: "active" })
      .where(
        and(
          eq(lobbyPlayers.lobbyId, lobby.id),
          eq(lobbyPlayers.userId, data.userId),
        ),
      );

    await broadcastLobbyChanged(lobby.id);
  });
