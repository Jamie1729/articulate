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

export const TEAM_COLORS = [
  { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700", bar: "bg-blue-500" },
  { bg: "bg-red-50", border: "border-red-200", text: "text-red-700", bar: "bg-red-500" },
  { bg: "bg-green-50", border: "border-green-200", text: "text-green-700", bar: "bg-green-500" },
  { bg: "bg-yellow-50", border: "border-yellow-200", text: "text-yellow-700", bar: "bg-yellow-500" },
  { bg: "bg-purple-50", border: "border-purple-200", text: "text-purple-700", bar: "bg-purple-500" },
  { bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-700", bar: "bg-orange-500" },
] as const;
