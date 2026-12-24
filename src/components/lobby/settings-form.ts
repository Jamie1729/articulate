import { formOptions, revalidateLogic } from "@tanstack/react-form";
import { toast } from "sonner";
import type { LobbySettings } from "@/lib/types";
import { lobbySettingsSchema } from "@/lib/validators";

const defaultValues: LobbySettings = {
  numTeams: "2",
  teamAssignment: "random",
  minPlayersPerTeam: 2,
  maxPlayersPerTeam: 8,
  roundDuration: 30,
  numSkips: "0",
  skipBehaviour: "back",
  winCondition: "board",
  boardSize: 40,
  numRounds: 5,
  categories: {
    Object: true,
    Nature: true,
    Random: true,
    Person: true,
    Action: true,
    World: true,
  },
  customWords: "",
  allowDuplicates: false,
};

/** Shared by the create page and the host's settings panel. */
export const lobbySettingsForm = formOptions({
  defaultValues,
  // Check on submit, then on every change until it's fixed
  validationLogic: revalidateLogic(),
  validators: { onDynamic: lobbySettingsSchema },
  // The field with the error may be hidden or scrolled out of view
  onSubmitInvalid: ({ value }) => {
    const { error } = lobbySettingsSchema.safeParse(value);
    if (error) toast.error(error.issues[0].message);
  },
});
