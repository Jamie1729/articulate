import type { Option } from "@/components/option-select";
import type { GameCategory, LobbySettings } from "@/lib/types";

export const CATEGORIES: GameCategory[] = [
  "Object",
  "Nature",
  "Random",
  "Person",
  "Action",
  "World",
];

export const TEAM_COUNT_OPTIONS: Option[] = ["2", "3", "4", "5", "6"].map(
  (n) => ({ value: n, label: `${n} teams` }),
);

export const SKIP_OPTIONS: Option[] = [
  { value: "0", label: "None" },
  ...["1", "2", "3", "4", "5"].map((n) => ({ value: n, label: n })),
  { value: "unlimited", label: "Unlimited" },
];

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
