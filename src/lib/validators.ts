import { z } from "zod";

// Everything the browser sends is checked against these on the server. The
// settings forms use the same schema, so they show the same messages.

const wholeNumber = (label: string, min: number, max: number) => {
  const error = `${label} must be a whole number from ${min} to ${max}`;
  return z.int({ error }).min(min, { error }).max(max, { error });
};

export const gameCategorySchema = z.enum([
  "Object",
  "Nature",
  "Random",
  "Person",
  "Action",
  "World",
]);

export const lobbySettingsSchema = z
  .object({
    numTeams: z.enum(["2", "3", "4", "5", "6"]),
    teamAssignment: z.enum(["random", "host", "self"]),
    minPlayersPerTeam: wholeNumber("Min players", 1, 20),
    maxPlayersPerTeam: wholeNumber("Max players", 1, 20),
    roundDuration: wholeNumber("Duration", 10, 300),
    numSkips: z.enum(["0", "1", "2", "3", "4", "5", "unlimited"]),
    skipBehaviour: z.enum(["back", "discard"]),
    winCondition: z.enum(["board", "rounds"]),
    boardSize: wholeNumber("Board size", 5, 200),
    numRounds: wholeNumber("Number of rounds", 1, 50),
    categories: z
      .record(gameCategorySchema, z.boolean())
      .refine((categories) => Object.values(categories).some(Boolean), {
        error: "Turn on at least one category",
      }),
    customWords: z
      .string()
      .max(10_000, { error: "Custom words can't be over 10,000 characters" }),
    allowDuplicates: z.boolean(),
  })
  .refine((s) => s.minPlayersPerTeam <= s.maxPlayersPerTeam, {
    path: ["maxPlayersPerTeam"],
    error: "Max players can't be lower than min players",
  });

const idSchema = z.string().min(1).max(64);
const teamNumberSchema = z.int().min(1).max(6).nullable();

export const lobbyCodeSchema = z.string().min(1).max(20);
export const lobbyPlayerSchema = z.object({
  code: lobbyCodeSchema,
  userId: idSchema,
});
export const setTeamSchema = z.object({
  code: lobbyCodeSchema,
  teamNumber: teamNumberSchema,
});
export const assignTeamSchema = lobbyPlayerSchema.extend({
  teamNumber: teamNumberSchema,
});
export const updateSettingsSchema = z.object({
  code: lobbyCodeSchema,
  settings: lobbySettingsSchema,
});

export const gameIdSchema = idSchema;
/** `word` is the card the describer saw, so a late double-tap is ignored. */
export const playCardSchema = z.object({
  gameId: gameIdSchema,
  word: z.string().max(500),
});

export const loginSearchSchema = z.object({
  // Paths on this site only, or a crafted link could send people elsewhere.
  // Browsers read "/\" and "/<tab>/" as "//", so those are refused too.
  redirect: z
    .string()
    .regex(/^\/(?!\/)[^\\\x00-\x1f]*$/)
    .default("/home")
    .catch("/home"),
});

export const signInSchema = z.object({
  email: z.email({ error: "Enter a valid email" }),
  password: z.string().min(1, { error: "Enter your password" }),
});

export const signUpSchema = signInSchema.extend({
  name: z.string().trim().min(1, { error: "Enter a display name" }),
  password: z.string().min(8, { error: "Use at least 8 characters" }),
});
