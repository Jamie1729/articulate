import type { z } from "zod";
import type { gameCategorySchema, lobbySettingsSchema } from "./validators";

export type GameCategory = z.infer<typeof gameCategorySchema>;

export type GameCard = {
  word: string;
  category: GameCategory;
};

export type GameTeamState = {
  boardPosition: number;
  score: number;
  describerIndex: number;
};

export type LobbySettings = z.infer<typeof lobbySettingsSchema>;
