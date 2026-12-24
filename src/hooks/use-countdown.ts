import { useState, useEffect, useRef } from "react";

export function useCountdown(
  turnStartedAt: Date | string | null,
  durationSecs: number,
  onExpire: () => void,
): number {
  const [timeLeft, setTimeLeft] = useState(durationSecs);
  const cbRef = useRef(onExpire);
  const firedRef = useRef(false);

  useEffect(() => {
    cbRef.current = onExpire;
  });

  useEffect(() => {
    firedRef.current = false;

    if (!turnStartedAt) {
      setTimeLeft(durationSecs);
      return;
    }

    const end = new Date(turnStartedAt).getTime() + durationSecs * 1000;

    const tick = () => {
      const rem = Math.ceil((end - Date.now()) / 1000);
      if (rem <= 0) {
        setTimeLeft(0);
        if (!firedRef.current) {
          firedRef.current = true;
          cbRef.current();
        }
      } else {
        setTimeLeft(rem);
      }
    };

    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [turnStartedAt, durationSecs]);

  return timeLeft;
}
