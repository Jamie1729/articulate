import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { GAME_CHANGED, gameTopic } from "@/lib/game-channel";
import { supabase } from "@/lib/supabase";
import { getGame } from "@/lib/server/game";
import { WaitingView } from "@/components/game/waiting-view";
import { ActiveView } from "@/components/game/active-view";
import { FinishedView } from "@/components/game/finished-view";
import { Scoreboard } from "@/components/game/scoreboard";
import type { Game } from "@/components/game/types";
import { Page } from "@/components/page";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const Route = createFileRoute("/_authed/game/$gameId")({
  loader: ({ params }) => getGame({ data: params.gameId }),
  component: GamePage,
});

function GamePage() {
  const { game: rawGame, currentCategory, currentUserId } = Route.useLoaderData();
  const game = rawGame as unknown as Game;
  const router = useRouter();

  useEffect(() => {
    const channel = supabase
      .channel(gameTopic(game.id))
      .on("broadcast", { event: GAME_CHANGED }, () => router.invalidate())
      .subscribe((status) => {
        // Catch up on anything missed while connecting or reconnecting
        if (status === "SUBSCRIBED") router.invalidate();
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [game.id]);

  const numTeams = parseInt(game.settings.numTeams);
  const teams = Array.from({ length: numTeams }, (_, i) => i + 1);
  const isDescriber = game.currentDescriberId === currentUserId;
  const currentDescriber = game.lobby.players.find(
    (p) => p.userId === game.currentDescriberId,
  );

  if (game.status === "finished") {
    return <FinishedView game={game} teams={teams} />;
  }

  return (
    <Page
      className="grid content-start items-start md:grid-cols-[1fr_18rem]"
      actions={
        <span className="text-sm font-medium tabular-nums">
          Round {game.roundNumber}
          {game.settings.winCondition === "rounds" &&
            ` of ${game.settings.numRounds}`}
        </span>
      }
    >
      {game.status === "active" ? (
        <ActiveView
          game={game}
          currentCategory={currentCategory}
          isDescriber={isDescriber}
          currentDescriber={currentDescriber}
        />
      ) : (
        <WaitingView
          game={game}
          isDescriber={isDescriber}
          currentDescriber={currentDescriber}
        />
      )}
      <Card>
        <CardHeader>
          <CardTitle>Scores</CardTitle>
        </CardHeader>
        <CardContent>
          <Scoreboard
            game={game}
            teams={teams}
            highlighted={[game.currentTeam]}
          />
        </CardContent>
      </Card>
    </Page>
  );
}
