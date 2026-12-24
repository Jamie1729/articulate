import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { startTurn } from "@/lib/server/game";
import { Spinner } from "@/components/ui/spinner";
import { TurnCard } from "./turn-card";
import type { Game, GamePlayer } from "./types";

export function WaitingView({
  game,
  isDescriber,
  currentDescriber,
}: {
  game: Game;
  isDescriber: boolean;
  currentDescriber: GamePlayer | undefined;
}) {
  const router = useRouter();
  const [starting, setStarting] = useState(false);

  const handleReady = async () => {
    setStarting(true);
    try {
      await startTurn({ data: game.id });
      router.invalidate();
    } catch {
      toast.error("Failed to start turn");
      setStarting(false);
    }
  };

  const name = currentDescriber?.name ?? "the describer";

  return (
    <TurnCard
      team={game.currentTeam}
      description="Up next"
      footer={
        isDescriber && (
          <Button
            size="lg"
            className="w-full"
            onClick={handleReady}
            disabled={starting}
          >
            {starting && <Spinner data-icon="inline-start" />}
            {starting ? "Starting…" : "I'm ready — Start"}
          </Button>
        )
      }
    >
      <h1 className="text-3xl font-bold">
        {isDescriber
          ? "Your turn to describe"
          : `${currentDescriber?.name ?? "Someone"} is up`}
      </h1>
      <p className="text-muted-foreground">
        {isDescriber
          ? `You have ${game.settings.roundDuration} seconds. The clock starts when you do.`
          : `Waiting for ${name} to start…`}
      </p>
    </TurnCard>
  );
}
