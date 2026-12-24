export function TeamName({ team }: { team: number }) {
  return (
    <span data-team={team} className="inline-flex items-center gap-2">
      <span className="size-2.5 shrink-0 rounded-full bg-team" />
      Team {team}
    </span>
  );
}
