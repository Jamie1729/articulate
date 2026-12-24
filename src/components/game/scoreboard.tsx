import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { TeamName } from "@/components/team-name";
import { getTeamScore, type Game } from "./types";

export function Scoreboard({
  game,
  teams,
  highlighted,
}: {
  game: Game;
  teams: number[];
  highlighted: number[];
}) {
  const { winCondition, boardSize } = game.settings;

  return (
    <ItemGroup>
      {teams.map((team) => {
        const score = getTeamScore(game, team);
        const names = game.lobby.players
          .filter((p) => p.teamNumber === team)
          .map((p) => p.name);

        return (
          <Item
            key={team}
            role="listitem"
            size="sm"
            data-team={team}
            variant={highlighted.includes(team) ? "muted" : "default"}
          >
            <ItemContent>
              <ItemTitle>
                <TeamName team={team} />
              </ItemTitle>
              <ItemDescription>{names.join(", ")}</ItemDescription>
            </ItemContent>
            <ItemActions className="tabular-nums">
              {winCondition === "board"
                ? `${score} / ${boardSize}`
                : `${score} pts`}
            </ItemActions>
            {winCondition === "board" && (
              <ItemFooter>
                <Progress
                  aria-label={`Team ${team} board position`}
                  value={Math.min(score, boardSize)}
                  max={boardSize}
                  className="w-full **:data-[slot=progress-indicator]:bg-team"
                />
              </ItemFooter>
            )}
          </Item>
        );
      })}
    </ItemGroup>
  );
}
