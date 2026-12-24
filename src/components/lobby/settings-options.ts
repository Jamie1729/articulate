import type { Option } from "@/components/option-select";
import type { LobbySettings } from "@/lib/types";
import { gameCategorySchema, lobbySettingsSchema } from "@/lib/validators";

const { numTeams, numSkips } = lobbySettingsSchema.shape;

export const CATEGORIES = gameCategorySchema.options;

export const TEAM_COUNT_OPTIONS: Option<LobbySettings["numTeams"]>[] =
  numTeams.options.map((n) => ({ value: n, label: `${n} teams` }));

const SKIP_LABELS: Partial<Record<LobbySettings["numSkips"], string>> = {
  "0": "None",
  unlimited: "Unlimited",
};
export const SKIP_OPTIONS: Option<LobbySettings["numSkips"]>[] =
  numSkips.options.map((n) => ({ value: n, label: SKIP_LABELS[n] ?? n }));

export const TEAM_ASSIGNMENT_OPTIONS: Option<
  LobbySettings["teamAssignment"]
>[] = [
  {
    value: "random",
    label: "Random",
    description: "Players are shuffled into teams automatically",
  },
  {
    value: "host",
    label: "Host assigns",
    description: "Host places each player into a team",
  },
  {
    value: "self",
    label: "Players choose",
    description: "Players choose their own team",
  },
];

export const SKIP_BEHAVIOUR_OPTIONS: Option<LobbySettings["skipBehaviour"]>[] =
  [
    { value: "back", label: "Return to deck" },
    { value: "discard", label: "Discard" },
  ];

export const WIN_CONDITION_OPTIONS: Option<LobbySettings["winCondition"]>[] = [
  {
    value: "board",
    label: "Classic board",
    description: "First team to reach the end of the board wins",
  },
  {
    value: "rounds",
    label: "Fixed rounds",
    description: "Most points after a set number of rounds",
  },
];
