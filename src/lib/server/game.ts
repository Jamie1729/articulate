import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { eq, and, inArray, notInArray, sql, asc } from "drizzle-orm";
import { auth } from "../auth";
import { db } from "../db";
import { broadcastGameChanged } from "../game-channel";
import { broadcastLobbyChanged } from "../lobby-channel";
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
): Promise<GameCard | null> {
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

  return card ? { word: card.word, category: card.category } : null;
}

type GameRow = typeof games.$inferSelect;

async function loadGame(gameId: string): Promise<GameRow> {
  const [game] = await db
    .select()
    .from(games)
    .where(eq(games.id, gameId))
    .limit(1);
  if (!game) throw new Error("Game not found");
  return game;
}

/**
 * Matches the game only while the card we read is still in play. Correct, skip
 * and end of turn all replace the card, so only one of them can win.
 */
const cardStillInPlay = (game: GameRow) =>
  and(
    eq(games.id, game.id),
    eq(games.status, "active"),
    sql`${games.currentCard}->>'word' = ${game.currentCard?.word}`,
  );

function isTurnExpired(game: GameRow): boolean {
  if (game.status !== "active" || !game.turnStartedAt) return false;
  const endsAt =
    game.turnStartedAt.getTime() + game.settings.roundDuration * 1000;
  return Date.now() >= endsAt;
}

async function endTurn(game: GameRow) {
  const next = advanceTurn(
    game.currentTeam,
    game.roundNumber,
    parseInt(game.settings.numTeams),
    game.teamStates,
    await getTeamPlayerIds(game.lobbyId),
  );
  const isFinished =
    game.settings.winCondition === "rounds" &&
    next.nextRound > game.settings.numRounds;

  const ended = await db.transaction(async (tx) => {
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
      .where(cardStillInPlay(game))
      .returning({ id: games.id });
    if (!won) return false;

    await tx.insert(gameTurns).values({
      id: crypto.randomUUID(),
      gameId: game.id,
      teamNumber: game.currentTeam,
      describerId: game.currentDescriberId!,
      card: game.currentCard!,
      outcome: "timeout",
      createdAt: new Date(),
    });
    return true;
  });

  if (ended) await broadcastGameChanged(game.id);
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

    if (players.length < numTeams)
      throw new Error("Every team needs at least one player");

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
    for (let team = 1; team <= numTeams; team++) {
      if (!teamPlayerIds[team])
        throw new Error("Every team needs at least one player");
    }
    const firstDescriberId = teamPlayerIds[1][0];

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

    await broadcastLobbyChanged(lobby.id);

    return { gameId };
  });

export const getGame = createServerFn({ method: "GET" })
  .inputValidator((gameId: string) => gameId)
  .handler(async ({ data: gameId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    let game = await loadGame(gameId);

    // There's no server timer: the first load after time is up ends the turn
    if (isTurnExpired(game)) {
      await endTurn(game);
      game = await loadGame(gameId);
    }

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

    const game = await loadGame(gameId);
    if (game.status !== "waiting") throw new Error("Not between turns");
    if (game.currentDescriberId !== session.user.id)
      throw new Error("Not your turn to describe");

    const card = await drawCard(game);
    if (!card) throw new Error("No cards available");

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

    await broadcastGameChanged(gameId);
  });

export const markCorrect = createServerFn({ method: "POST" })
  .inputValidator((data: { gameId: string; word: string }) => data)
  .handler(async ({ data: { gameId, word } }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const game = await loadGame(gameId);
    const { currentCard, settings } = game;
    if (game.status !== "active" || !currentCard)
      throw new Error("No active turn");
    if (game.currentDescriberId !== session.user.id)
      throw new Error("Not your turn to describe");
    // A late double-tap would otherwise act on a card nobody has seen
    if (currentCard.word !== word) return;

    const teamStates = game.teamStates.map((s) => ({ ...s }));
    const team = teamStates[game.currentTeam - 1];
    if (settings.winCondition === "board") team.boardPosition++;
    else team.score++;

    const hasWon =
      settings.winCondition === "board" &&
      team.boardPosition >= settings.boardSize;

    // The team keeps going until time runs out. With no cards left, nobody can
    // carry on, so the game ends.
    const nextCard = hasWon ? null : await drawCard(game, [currentCard.word]);

    const counted = await db.transaction(async (tx) => {
      const [won] = await tx
        .update(games)
        .set(
          nextCard
            ? { teamStates, currentCard: nextCard }
            : {
                teamStates,
                status: "finished",
                currentCard: null,
                turnStartedAt: null,
              },
        )
        .where(cardStillInPlay(game))
        .returning({ id: games.id });
      if (!won) return false;

      await tx.insert(gameTurns).values({
        id: crypto.randomUUID(),
        gameId,
        teamNumber: game.currentTeam,
        describerId: session.user.id,
        card: currentCard,
        outcome: "correct",
        createdAt: new Date(),
      });
      return true;
    });

    if (counted) await broadcastGameChanged(gameId);
  });

export const skipCard = createServerFn({ method: "POST" })
  .inputValidator((data: { gameId: string; word: string }) => data)
  .handler(async ({ data: { gameId, word } }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) throw new Error("Unauthorized");

    const game = await loadGame(gameId);
    if (game.status !== "active" || !game.currentCard)
      throw new Error("No active turn");
    if (game.currentDescriberId !== session.user.id)
      throw new Error("Not your turn to describe");
    // A late double-tap would otherwise act on a card nobody has seen
    if (game.currentCard.word !== word) return;

    const { numSkips } = game.settings;
    if (numSkips !== "unlimited" && game.skipsUsed >= parseInt(numSkips))
      throw new Error("No skips remaining");

    const card = await drawCard(game, [game.currentCard.word]);
    if (!card) throw new Error("No other cards left");

    const [skipped] = await db
      .update(games)
      .set({ currentCard: card, skipsUsed: game.skipsUsed + 1 })
      .where(cardStillInPlay(game))
      .returning({ id: games.id });

    if (skipped) await broadcastGameChanged(gameId);
  });
