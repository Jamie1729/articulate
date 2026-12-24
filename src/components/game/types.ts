import type { GameCard, GameTeamState, LobbySettings } from "@/lib/types";

export type GamePlayer = {
  userId: string;
  teamNumber: number | null;
  name: string;
};

export type Game = {
  id: string;
  status: "waiting" | "active" | "finished";
  settings: LobbySettings;
  currentTeam: number;
  currentDescriberId: string | null;
  currentCard: GameCard | null;
  turnStartedAt: Date | string | null;
  roundNumber: number;
  skipsUsed: number;
  teamStates: GameTeamState[];
  lobby: { players: GamePlayer[] };
};

/** Spaces moved in board mode, points in rounds mode. */
export function getTeamScore(game: Game, team: number): number {
  const state = game.teamStates[team - 1];
  return (
    (game.settings.winCondition === "board"
      ? state?.boardPosition
      : state?.score) ?? 0
  );
}
