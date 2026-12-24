import type { ReactNode } from "react";

/** Clockwise, as on the board. Null is the white spade space. */
const SPACES = [
  "Object",
  "Nature",
  "Random",
  "Person",
  "World",
  null,
  "Action",
] as const;

const LAPS = 6;
const ANGLE = 360 / (SPACES.length * LAPS);
const INNER = 100;
const OUTER = 190;

/** One space, pointing right from the centre. The others are rotated copies. */
const half = (ANGLE / 2) * (Math.PI / 180);
const point = (radius: number, angle: number) =>
  `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
const SPACE_PATH = `M${point(INNER, -half)} L${point(OUTER, -half)} A${OUTER} ${OUTER} 0 0 1 ${point(OUTER, half)} L${point(INNER, half)}Z`;

/** The game board, with `children` in the middle. */
export function BoardWheel({ children }: { children: ReactNode }) {
  return (
    <div className="@container relative aspect-square w-full max-w-[min(36rem,60svh)]">
      <svg aria-hidden viewBox="-200 -200 400 400" className="size-full">
        <circle r={198} className="fill-secondary stroke-primary" />
        {Array.from({ length: SPACES.length * LAPS }, (_, i) => {
          const category = SPACES[i % SPACES.length];
          return (
            <g
              key={i}
              data-category={category ?? "Spade"}
              transform={`rotate(${(i * ANGLE).toFixed(2)})`}
            >
              <path d={SPACE_PATH} className="fill-category stroke-primary" />
              <text
                x={(INNER + OUTER) / 2}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-category-foreground font-heading text-[15px] font-bold"
              >
                {category ?? "♠\uFE0E"}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-1/4 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}
