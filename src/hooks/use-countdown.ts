import { useState, useEffect } from "react";

/** Whole seconds left until `endsAt` (epoch ms). Never below zero. */
export function useCountdown(endsAt: number): number {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}
