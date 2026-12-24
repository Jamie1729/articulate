import { Button } from "@/components/ui/button";
import { TEAM_COLORS, type Game } from "./types";

export function FinishedView({
  game,
  teamNums,
  onHome,
}: {
  game: Game;
  teamNums: number[];
  onHome: () => void;
}) {
  const getValue = (team: number) =>
    game.settings.winCondition === "board"
      ? (game.teamStates[team - 1]?.boardPosition ?? 0)
      : (game.teamStates[team - 1]?.score ?? 0);

  const maxVal = Math.max(...teamNums.map(getValue));
  const winners = teamNums.filter((t) => getValue(t) === maxVal);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 space-y-10">
      <div className="text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Game over
        </p>
        <h1 className="text-4xl font-bold">
          {winners.length > 1 ? "It's a tie!" : `Team ${winners[0]} wins!`}
        </h1>
      </div>

      <div className="w-full max-w-xs space-y-2">
        {[...teamNums]
          .sort((a, b) => getValue(b) - getValue(a))
          .map((team) => {
            const color = TEAM_COLORS[(team - 1) % TEAM_COLORS.length];
            const val = getValue(team);
            const isWinner = winners.includes(team);
            return (
              <div
                key={team}
                className={`flex items-center justify-between rounded-lg border-2 px-4 py-3 ${color.bg} ${
                  isWinner ? color.border : "border-transparent"
                }`}
              >
                <span className={`font-semibold ${color.text}`}>
                  Team {team}
                </span>
                <span className="font-bold tabular-nums">
                  {game.settings.winCondition === "board"
                    ? `${val} spaces`
                    : `${val} pts`}
                </span>
              </div>
            );
          })}
      </div>

      <Button size="lg" onClick={onHome}>
        Back to Home
      </Button>
    </div>
  );
}
