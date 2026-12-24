import { broadcast } from "./broadcast";

export const GAME_CHANGED = "game_changed";

export const gameTopic = (gameId: string) => `game:${gameId}`;

/** Call after every write to a game. */
export const broadcastGameChanged = (gameId: string) =>
  broadcast(gameTopic(gameId), GAME_CHANGED);
