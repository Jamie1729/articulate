import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { markCorrect, skipCard, timeExpired } from "@/lib/server/game";
import { useCountdown } from "@/hooks/use-countdown";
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

  const handleExpire = async () => {
    try {
      await timeExpired({ data: game.id });
      router.invalidate();
    } catch {}
  };

  const timeLeft = useCountdown(
    game.turnStartedAt,
    game.settings.roundDuration,
    handleExpire,
  );

  const pct = timeLeft / game.settings.roundDuration;
  const timerClass =
    pct > 0.5
      ? "text-foreground"
      : pct > 0.25
        ? "text-amber-500"
        : "text-destructive";

  const numSkips = game.settings.numSkips;
  const skipsAllowed = numSkips === "unlimited" ? Infinity : parseInt(numSkips);
  const skipsLeft = Math.max(0, skipsAllowed - game.skipsUsed);
  const canSkip = numSkips !== "0" && skipsLeft > 0;

  const handleCorrect = async () => {
    setActing(true);
    try {
      await markCorrect({ data: game.id });
      router.invalidate();
    } catch {
      toast.error("Failed to mark correct");
      setActing(false);
    }
  };

  const handleSkip = async () => {
    setActing(true);
    try {
      await skipCard({ data: game.id });
      router.invalidate();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to skip");
      setActing(false);
    }
  };

  const category = isDescriber
    ? (game.currentCard?.category ?? currentCategory)
    : currentCategory;

  return (
    <div className="max-w-sm w-full space-y-6 text-center">
      <div className={`text-7xl font-bold tabular-nums leading-none ${timerClass}`}>
        {timeLeft}
      </div>

      <div className="rounded-2xl border-2 bg-card shadow-sm px-8 py-10 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {category ?? "—"}
        </p>
        {isDescriber ? (
          <p className="text-4xl font-bold leading-tight">
            {game.currentCard?.word}
          </p>
        ) : (
          <p className="text-base text-muted-foreground mt-1">
            {currentDescriber?.name ?? "The describer"} is describing…
          </p>
        )}
      </div>

      {isDescriber && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Button
              size="lg"
              variant="outline"
              onClick={handleSkip}
              disabled={acting || !canSkip}
            >
              Skip
            </Button>
            <Button
              size="lg"
              onClick={handleCorrect}
              disabled={acting}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Correct!
            </Button>
          </div>

          {numSkips !== "0" && (
            <p className="text-xs text-muted-foreground">
              {numSkips === "unlimited"
                ? `${game.skipsUsed} skips used`
                : `${skipsLeft} skip${skipsLeft !== 1 ? "s" : ""} remaining`}
            </p>
          )}
        </>
      )}
    </div>
  );
}
