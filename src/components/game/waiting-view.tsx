import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { startTurn } from "@/lib/server/game";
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

  return (
    <div className="max-w-sm w-full text-center space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Team {game.currentTeam}&rsquo;s turn
        </p>
        <h2 className="text-2xl font-bold">
          {isDescriber
            ? "Your turn to describe"
            : `${currentDescriber?.name ?? "Someone"} is up`}
        </h2>
      </div>

      {isDescriber ? (
        <Button
          size="lg"
          className="w-full"
          onClick={handleReady}
          disabled={starting}
        >
          {starting ? "Starting…" : "I'm ready — Start"}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">
          Waiting for {currentDescriber?.name ?? "the describer"} to
          start…
        </p>
      )}
    </div>
  );
}
