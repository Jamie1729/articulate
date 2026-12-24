import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { CheckIcon, HourglassIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { markCorrect, skipCard } from "@/lib/server/game";
import { useCountdown } from "@/hooks/use-countdown";
import { cn } from "@/lib/utils";
import { TurnCard } from "./turn-card";
import type { Game, GamePlayer } from "./types";

export function ActiveView({
  game,
  currentCategory,
  isDescriber,
  currentDescriber,
}: {
  game: Game;
  currentCategory: string | null;
  isDescriber: boolean;
  currentDescriber: GamePlayer | undefined;
}) {
  const router = useRouter();
  const [acting, setActing] = useState(false);

  const endsAt =
    new Date(game.turnStartedAt ?? 0).getTime() +
    game.settings.roundDuration * 1000;
  const timeLeft = useCountdown(endsAt);
  const expired = timeLeft <= 0;

  // Loading the game ends the turn once the server agrees time is up. This
  // device's clock may be fast, so keep refetching until this view goes away.
  useEffect(() => {
    if (!expired) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const refetch = async () => {
      await router.invalidate();
      if (!cancelled) timer = setTimeout(refetch, 1000);
    };

    refetch();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [expired]);

  const almostOut = timeLeft <= game.settings.roundDuration / 4;

  const numSkips = game.settings.numSkips;
  const skipsAllowed = numSkips === "unlimited" ? Infinity : parseInt(numSkips);
  const skipsLeft = Math.max(0, skipsAllowed - game.skipsUsed);
  const canSkip = numSkips !== "0" && skipsLeft > 0;

  const handleCorrect = async () => {
    if (!game.currentCard) return;
    setActing(true);
    try {
      await markCorrect({
        data: { gameId: game.id, word: game.currentCard.word },
      });
      await router.invalidate();
    } catch {
      toast.error("Failed to mark correct");
    } finally {
      setActing(false);
    }
  };

  const handleSkip = async () => {
    if (!game.currentCard) return;
    setActing(true);
    try {
      await skipCard({
        data: { gameId: game.id, word: game.currentCard.word },
      });
      await router.invalidate();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to skip");
    } finally {
      setActing(false);
    }
  };

  const category = isDescriber
    ? (game.currentCard?.category ?? currentCategory)
    : currentCategory;

  const describerName = currentDescriber?.name ?? "The describer";

  return (
    <TurnCard
      team={game.currentTeam}
      category={category}
      description={
        isDescriber ? "You're describing" : `${describerName} is describing`
      }
      action={
        <span
          className={cn(
            "flex items-center gap-2 text-5xl font-bold tabular-nums",
            almostOut && "text-destructive",
          )}
          suppressHydrationWarning // server and browser may render different seconds
        >
          <HourglassIcon aria-hidden className="size-8" />
          {timeLeft}
        </span>
      }
      footer={
        isDescriber && (
          <>
            {numSkips !== "0" && (
              <Button
                size="lg"
                variant="outline"
                className="flex-1"
                onClick={handleSkip}
                disabled={acting || !canSkip}
              >
                {numSkips === "unlimited" ? "Skip" : `Skip (${skipsLeft} left)`}
              </Button>
            )}
            <Button
              size="lg"
              className="flex-1"
              onClick={handleCorrect}
              disabled={acting}
            >
              <CheckIcon data-icon="inline-start" />
              Correct
            </Button>
          </>
        )
      }
    >
      <p className="text-4xl font-bold text-balance wrap-anywhere">
        {isDescriber ? game.currentCard?.word : "Listen and guess!"}
      </p>
    </TurnCard>
  );
}
