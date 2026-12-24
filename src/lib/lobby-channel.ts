import { broadcast } from "./broadcast";

export const LOBBY_CHANGED = "lobby_changed";

export const lobbyTopic = (lobbyId: string) => `lobby:${lobbyId}`;

/** Call after every write to a lobby or its players. */
export const broadcastLobbyChanged = (lobbyId: string) =>
  broadcast(lobbyTopic(lobbyId), LOBBY_CHANGED);
