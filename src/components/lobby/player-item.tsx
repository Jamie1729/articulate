import { CrownIcon, UserXIcon } from "lucide-react";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Button } from "@/components/ui/button";
import { OptionSelect } from "@/components/option-select";
import { PresenceDot } from "./presence-dot";

export type Player = {
  userId: string;
  teamNumber: number | null;
  user: { id: string; name: string };
};

/** Pass `onSetTeam` or `onKick` only when the viewer is allowed to do it. */
export function PlayerItem({
  player,
  isYou,
  isHost,
  isOnline,
  teams,
  onSetTeam,
  onKick,
}: {
  player: Player;
  isYou: boolean;
  isHost: boolean;
  isOnline: boolean;
  teams: number[];
  onSetTeam?: (team: number | null) => void;
  onKick?: () => void;
}) {
  const teamOptions = teams.map((t) => ({
    value: String(t),
    label: `Team ${t}`,
  }));
  if (player.teamNumber !== null) {
    teamOptions.unshift({ value: "", label: "Unassign" });
  }

  return (
    <Item role="listitem" size="xs">
      <ItemMedia>
        <PresenceDot isOnline={isOnline} />
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="max-w-full">
          <span className="truncate">{player.user.name}</span>
          {isHost && <CrownIcon aria-label="Host" className="size-3.5" />}
          {isYou && <span className="text-muted-foreground">(you)</span>}
        </ItemTitle>
      </ItemContent>
      {(onSetTeam || onKick) && (
        <ItemActions>
          {onSetTeam && (
            <OptionSelect
              size="sm"
              aria-label={`Team for ${player.user.name}`}
              placeholder="Pick team"
              options={teamOptions}
              value={player.teamNumber?.toString() ?? null}
              onValueChange={(val) => onSetTeam(val ? parseInt(val) : null)}
            />
          )}
          {onKick && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onKick}
              title="Kick player"
              aria-label={`Kick ${player.user.name}`}
            >
              <UserXIcon />
            </Button>
          )}
        </ItemActions>
      )}
    </Item>
  );
}
