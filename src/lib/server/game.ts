import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/start-server-core";
import { eq, and, inArray, notInArray, sql, asc } from "drizzle-orm";
import { auth } from "../auth";
import { db } from "../db";
import { lobbies, lobbyPlayers, games, gameTurns, cards, user } from "../schema";
import type { LobbySettings, GameCard, GameTeamState } from "../types";
import { shuffle } from "../utils";

// ── Helpers ──────────────────────────────────────────────────────────────────

async function getTeamPlayerIds(
  lobbyId: string,
): Promise<Record<number, string[]>> {
  const players = await db
    .select()
    .from(lobbyPlayers)
    .where(
      and(eq(lobbyPlayers.lobbyId, lobbyId), eq(lobbyPlayers.status, "active")),
    )
    .orderBy(asc(lobbyPlayers.joinedAt));

  const byTeam: Record<number, string[]> = {};
  for (const p of players) {
    if (p.teamNumber !== null) {
      byTeam[p.teamNumber] ??= [];
      byTeam[p.teamNumber].push(p.userId);
    }
  }
  return byTeam;
}

function advanceTurn(
  currentTeam: number,
  roundNumber: number,
  numTeams: number,
  teamStates: GameTeamState[],
  teamPlayerIds: Record<number, string[]>,
): {
  nextTeam: number;
  nextRound: number;
  nextDescriberId: string;
  teamStates: GameTeamState[];
} {
  const updated = teamStates.map((s) => ({ ...s }));

  // Normalize before rotating — guards against stale index if players left mid-game
  const currentPlayers = teamPlayerIds[currentTeam] ?? [];
  if (currentPlayers.length > 0) {
    const safeIdx =
      updated[currentTeam - 1].describerIndex % currentPlayers.length;
    updated[currentTeam - 1].describerIndex =
      (safeIdx + 1) % currentPlayers.length;
  }

  const nextTeam = (currentTeam % numTeams) + 1;
  const nextRound = nextTeam === 1 ? roundNumber + 1 : roundNumber;
  const nextPlayers = teamPlayerIds[nextTeam] ?? [];
  if (nextPlayers.length === 0) throw new Error("No players in next team");

  // Normalize next team's index and persist the corrected value
  const nextIdx = updated[nextTeam - 1].describerIndex % nextPlayers.length;
  updated[nextTeam - 1].describerIndex = nextIdx;
  const nextDescriberId = nextPlayers[nextIdx];

  return { nextTeam, nextRound, nextDescriberId, teamStates: updated };
}

async function drawCard(
  game: { id: string; settings: LobbySettings; currentCard: GameCard | null },
  extraExcludes: string[] = [],
): Promise<GameCard> {
  const { settings } = game;
  const enabledCategories = (
    Object.entries(settings.categories) as [string, boolean][]
  )
    .filter(([, on]) => on)
    .map(([cat]) => cat);

  if (enabledCategories.length === 0) throw new Error("No categories enabled");

  const conditions: ReturnType<typeof eq>[] = [
    inArray(cards.category, enabledCategories as any[]),
  ];

  if (!settings.allowDuplicates || extraExcludes.length > 0) {
    const excludeWords = [...extraExcludes];

    if (!settings.allowDuplicates) {
      const used = await db
        .select({ card: gameTurns.card })
        .from(gameTurns)
        .where(eq(gameTurns.gameId, game.id));
      for (const t of used) {
        if (t.card) excludeWords.push((t.card as GameCard).word);
      }
    }

    if (excludeWords.length > 0) {
      conditions.push(notInArray(cards.word, excludeWords) as any);
    }
  }

  const [card] = await db
    .select()
    .from(cards)
    .where(and(...(conditions as any[])))
    .orderBy(sql`RANDOM()`)
    .limit(1);

  if (!card) throw new Error("No cards available");
  return { word: card.word, category: card.category };
}

// ── Server functions ──────────────────────────────────────────────────────────

export const startGame = createServerFn({ method: "POST" })
  .inputValidator((code: string) => code)
  .handler(async ({ data: code }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const [lobby] = await db
      .select()
      .from(lobbies)
      .where(eq(lobbies.code, code))
      .limit(1);

    if (!lobby) throw new Error("Lobby not found");
    if (lobby.hostId !== session.user.id)
      throw new Error("Only the host can start the game");
    if (lobby.status !== "waiting")
      throw new Error("Lobby is not in waiting state");

    const players = await db
      .select()
      .from(lobbyPlayers)
      .where(
        and(
          eq(lobbyPlayers.lobbyId, lobby.id),
          eq(lobbyPlayers.status, "active"),
        ),
      )
      .orderBy(asc(lobbyPlayers.joinedAt));

    const numTeams = parseInt(lobby.settings.numTeams);

    if (lobby.settings.teamAssignment === "random") {
      const shuffled = shuffle(players);
      for (let i = 0; i < shuffled.length; i++) {
        await db
          .update(lobbyPlayers)
          .set({ teamNumber: (i % numTeams) + 1 })
          .where(eq(lobbyPlayers.id, shuffled[i].id));
      }
    }

    const teamPlayerIds = await getTeamPlayerIds(lobby.id);
    const firstDescriberId = teamPlayerIds[1]?.[0];
    if (!firstDescriberId) throw new Error("No players in team 1");

    const teamStates: GameTeamState[] = Array.from(
      { length: numTeams },
      () => ({
        boardPosition: 0,
        score: 0,
        describerIndex: 0,
      }),
    );

    const gameId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.insert(games).values({
        id: gameId,
        lobbyId: lobby.id,
        status: "waiting",
        settings: lobby.settings,
        currentTeam: 1,
        currentDescriberId: firstDescriberId,
        roundNumber: 1,
        skipsUsed: 0,
        teamStates,
        createdAt: new Date(),
      });
      await tx
        .update(lobbies)
        .set({ status: "playing", currentGameId: gameId })
        .where(eq(lobbies.id, lobby.id));
    });

    return { gameId };
  });

export const getGame = createServerFn({ method: "GET" })
  .inputValidator((gameId: string) => gameId)
  .handler(async ({ data: gameId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const [game] = await db
      .select()
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);

    if (!game) throw new Error("Game not found");

    const [lobby] = await db
      .select()
      .from(lobbies)
      .where(eq(lobbies.id, game.lobbyId))
      .limit(1);

    const players = await db
      .select({
        id: lobbyPlayers.id,
        lobbyId: lobbyPlayers.lobbyId,
        userId: lobbyPlayers.userId,
        teamNumber: lobbyPlayers.teamNumber,
        status: lobbyPlayers.status,
        joinedAt: lobbyPlayers.joinedAt,
        name: user.name,
      })
      .from(lobbyPlayers)
      .innerJoin(user, eq(lobbyPlayers.userId, user.id))
      .where(
        and(
          eq(lobbyPlayers.lobbyId, game.lobbyId),
          eq(lobbyPlayers.status, "active"),
        ),
      )
      .orderBy(asc(lobbyPlayers.joinedAt));

    return {
      game: {
        ...game,
        currentCard:
          game.currentDescriberId === session.user.id
            ? game.currentCard
            : null,
        lobby: { ...lobby, players },
      },
      currentCategory: game.currentCard?.category ?? null,
      currentUserId: session.user.id,
    };
  });

export const startTurn = createServerFn({ method: "POST" })
  .inputValidator((gameId: string) => gameId)
  .handler(async ({ data: gameId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const [game] = await db
      .select()
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);

    if (!game) throw new Error("Game not found");
    if (game.status !== "waiting") throw new Error("Not between turns");
    if (game.currentDescriberId !== session.user.id)
      throw new Error("Not your turn to describe");

    const card = await drawCard(game);

    // Optimistic lock: only write if still waiting (guards against double-tap)
    await db
      .update(games)
      .set({
        status: "active",
        currentCard: card,
        turnStartedAt: new Date(),
        skipsUsed: 0,
      })
      .where(and(eq(games.id, gameId), eq(games.status, "waiting")));
  });

export const markCorrect = createServerFn({ method: "POST" })
  .inputValidator((gameId: string) => gameId)
  .handler(async ({ data: gameId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const [game] = await db
      .select()
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);

    if (!game) throw new Error("Game not found");
    if (game.status !== "active") throw new Error("No active turn");
    if (game.currentDescriberId !== session.user.id)
      throw new Error("Not your turn to describe");
    if (!game.currentCard) throw new Error("No current card");

    const numTeams = parseInt(game.settings.numTeams);
    const teamStates = game.teamStates.map((s) => ({ ...s }));
    const currentTeamIdx = game.currentTeam - 1;

    let nextState: ReturnType<typeof advanceTurn> | null = null;
    let isFinished = false;

    if (game.settings.winCondition === "board") {
      teamStates[currentTeamIdx].boardPosition++;
      if (teamStates[currentTeamIdx].boardPosition >= game.settings.boardSize) {
        isFinished = true;
      }
    } else {
      teamStates[currentTeamIdx].score++;
    }

    if (!isFinished) {
      const teamPlayerIds = await getTeamPlayerIds(game.lobbyId);
      nextState = advanceTurn(
        game.currentTeam,
        game.roundNumber,
        numTeams,
        teamStates,
        teamPlayerIds,
      );
      isFinished =
        game.settings.winCondition === "rounds" &&
        nextState.nextRound > game.settings.numRounds;
    }

    await db.transaction(async (tx) => {
      // Optimistic lock: only one of markCorrect / timeExpired can win per turn
      const [won] = await tx
        .update(games)
        .set(
          isFinished || !nextState
            ? {
                status: "finished",
                teamStates,
                currentCard: null,
                turnStartedAt: null,
              }
            : {
                status: "waiting",
                teamStates: nextState.teamStates,
                currentTeam: nextState.nextTeam,
                currentDescriberId: nextState.nextDescriberId,
                currentCard: null,
                turnStartedAt: null,
                roundNumber: nextState.nextRound,
                skipsUsed: 0,
              },
        )
        .where(and(eq(games.id, gameId), eq(games.status, "active")))
        .returning({ id: games.id });

      if (!won) return;

      await tx.insert(gameTurns).values({
        id: crypto.randomUUID(),
        gameId,
        teamNumber: game.currentTeam,
        describerId: session.user.id,
        card: game.currentCard!,
        outcome: "correct",
        createdAt: new Date(),
      });
    });
  });

export const skipCard = createServerFn({ method: "POST" })
  .inputValidator((gameId: string) => gameId)
  .handler(async ({ data: gameId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const [game] = await db
      .select()
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);

    if (!game) throw new Error("Game not found");
    if (game.status !== "active") throw new Error("No active turn");
    if (game.currentDescriberId !== session.user.id)
      throw new Error("Not your turn to describe");

    const { numSkips } = game.settings;
    const newCard = await drawCard(
      game,
      game.currentCard ? [game.currentCard.word] : [],
    );

    // Atomically check skip budget and swap card in one UPDATE
    const skipCheck =
      numSkips === "unlimited"
        ? sql`true`
        : sql`${games.skipsUsed} < ${parseInt(numSkips)}`;

    const [updated] = await db
      .update(games)
      .set({ currentCard: newCard, skipsUsed: sql`${games.skipsUsed} + 1` })
      .where(and(eq(games.id, gameId), eq(games.status, "active"), skipCheck))
      .returning({ id: games.id });

    if (!updated) throw new Error("No skips remaining");
  });

export const timeExpired = createServerFn({ method: "POST" })
  .inputValidator((gameId: string) => gameId)
  .handler(async ({ data: gameId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const [game] = await db
      .select()
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);

    if (!game) throw new Error("Game not found");
    if (game.status !== "active") return;

    const numTeams = parseInt(game.settings.numTeams);
    const teamPlayerIds = await getTeamPlayerIds(game.lobbyId);
    const next = advanceTurn(
      game.currentTeam,
      game.roundNumber,
      numTeams,
      game.teamStates,
      teamPlayerIds,
    );

    const isFinished =
      game.settings.winCondition === "rounds" &&
      next.nextRound > game.settings.numRounds;

    await db.transaction(async (tx) => {
      // Optimistic lock: only one of timeExpired / markCorrect can win per turn
      const [won] = await tx
        .update(games)
        .set({
          status: isFinished ? "finished" : "waiting",
          teamStates: next.teamStates,
          currentTeam: next.nextTeam,
          currentDescriberId: next.nextDescriberId,
          currentCard: null,
          turnStartedAt: null,
          roundNumber: next.nextRound,
          skipsUsed: 0,
        })
        .where(and(eq(games.id, gameId), eq(games.status, "active")))
        .returning({ id: games.id });

      if (!won) return;

      if (game.currentCard && game.currentDescriberId) {
        await tx.insert(gameTurns).values({
          id: crypto.randomUUID(),
          gameId,
          teamNumber: game.currentTeam,
          describerId: game.currentDescriberId,
          card: game.currentCard,
          outcome: "timeout",
          createdAt: new Date(),
        });
      }
    });
  });
