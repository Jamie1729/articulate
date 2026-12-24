import { Link } from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Page } from "@/components/page";
import { Scoreboard } from "./scoreboard";
import { getTeamScore, type Game } from "./types";

export function FinishedView({ game, teams }: { game: Game; teams: number[] }) {
  const ranked = [...teams].sort(
    (a, b) => getTeamScore(game, b) - getTeamScore(game, a),
  );
  const topScore = getTeamScore(game, ranked[0]);
  const winners = ranked.filter((t) => getTeamScore(game, t) === topScore);

  return (
    <Page className="max-w-md justify-center">
      <Card>
        <CardHeader className="text-center">
          <CardDescription>Game over</CardDescription>
          <CardTitle>
            <h1 className="text-3xl font-bold">
              {winners.length > 1 ? "It's a tie!" : `Team ${winners[0]} wins!`}
            </h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Scoreboard game={game} teams={ranked} highlighted={winners} />
        </CardContent>
        <CardFooter>
          <Link
            to="/home"
            className={buttonVariants({ size: "lg", className: "w-full" })}
          >
            Back to Home
          </Link>
        </CardFooter>
      </Card>
    </Page>
  );
}
