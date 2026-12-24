/** A team's playing piece and name. */
export function TeamName({ team }: { team: number }) {
  return (
    <span data-team={team} className="inline-flex items-center gap-2">
      <svg
        aria-hidden
        viewBox="0 0 16 24"
        className="h-5 shrink-0 fill-team stroke-foreground"
        strokeWidth={1.25}
        strokeLinejoin="round"
      >
        <path d="M8 1c1.3 0 2 .9 2.300 2.200L15 21c0 1.300-3 2-7 2s-7-.7-7-2L5.700 3.200C6 1.900 6.700 1 8 1Z" />
      </svg>
      Team {team}
    </span>
  );
}
