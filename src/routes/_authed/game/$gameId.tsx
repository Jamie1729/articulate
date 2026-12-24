import { createFileRoute, Link, useRouter, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { getGame } from "@/lib/server/game";
import { WaitingView } from "@/components/game/waiting-view";
import { ActiveView } from "@/components/game/active-view";
import { FinishedView } from "@/components/game/finished-view";
import { TEAM_COLORS, type Game } from "@/components/game/types";

export const Route = createFileRoute("/_authed/game/$gameId")({
  loader: ({ params }) => getGame({ data: params.gameId }),
  component: GamePage,
});

function GamePage() {
  const { game: rawGame, currentCategory, currentUserId } = Route.useLoaderData();
  const game = rawGame as unknown as Game;
  const router = useRouter();
  const navigate = useNavigate();

  useEffect(() => {
    const channel = supabase
      .channel(`game:${game.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "games",
          filter: `id=eq.${game.id}`,
        },
        () => router.invalidate(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [game.id]);

  const numTeams = parseInt(game.settings.numTeams);
  const teamNums = Array.from({ length: numTeams }, (_, i) => i + 1);
  const isDescriber = game.currentDescriberId === currentUserId;
  const currentDescriber = game.lobby.players.find(
    (p) => p.userId === game.currentDescriberId,
  );

  if (game.status === "finished") {
    return (
      <FinishedView
        game={game}
        teamNums={teamNums}
        onHome={() => navigate({ to: "/home" })}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b px-6 py-3 flex items-center justify-between shrink-0">
        <Link to="/home" className="font-bold tracking-tight text-sm">
          Articulate
        </Link>
        <span className="text-sm font-medium tabular-nums">
          Round {game.roundNumber}
          {game.settings.winCondition === "rounds" &&
            ` of ${game.settings.numRounds}`}
        </span>
        <div className="w-20" />
      </header>

      <div className="border-b px-4 py-3 shrink-0">
        <div className="max-w-3xl mx-auto flex gap-3 justify-center flex-wrap">
          {teamNums.map((team) => {
            const color = TEAM_COLORS[(team - 1) % TEAM_COLORS.length];
            const state = game.teamStates[team - 1];
            const isCurrent = team === game.currentTeam;
            const pos = state?.boardPosition ?? 0;
            const score = state?.score ?? 0;

            return (
              <div
                key={team}
                className={`flex flex-col gap-1.5 px-4 py-2 rounded-lg border min-w-28 transition-colors ${
                  isCurrent ? `${color.bg} ${color.border}` : "border-transparent"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <span
                    className={`text-xs font-semibold ${isCurrent ? color.text : "text-muted-foreground"}`}
                  >
                    Team {team}
                  </span>
                  <span className="text-sm font-bold tabular-nums">
                    {game.settings.winCondition === "board" ? pos : score}
                  </span>
                </div>
                {game.settings.winCondition === "board" && (
                  <div className="h-1 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full ${color.bar} transition-all duration-500`}
                      style={{
                        width: `${Math.min(100, (pos / game.settings.boardSize) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        {game.status === "waiting" && (
          <WaitingView
            game={game}
            isDescriber={isDescriber}
            currentDescriber={currentDescriber}
          />
        )}
        {game.status === "active" && (
          <ActiveView
            game={game}
            currentCategory={currentCategory}
            isDescriber={isDescriber}
            currentDescriber={currentDescriber}
          />
        )}
      </main>
    </div>
  );
}
