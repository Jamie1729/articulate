import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty, EmptyDescription } from "@/components/ui/empty";
import { ItemGroup } from "@/components/ui/item";
import type { Player } from "./player-item";

/** A titled list of players: a team, the unassigned, or the whole lobby. */
export function PlayerCard({
  title,
  description,
  players,
  renderPlayer,
}: {
  title: ReactNode;
  description?: ReactNode;
  players: Player[];
  renderPlayer: (player: Player) => ReactNode;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {players.length > 0 ? (
          <ItemGroup>{players.map(renderPlayer)}</ItemGroup>
        ) : (
          <Empty>
            <EmptyDescription>No players yet</EmptyDescription>
          </Empty>
        )}
      </CardContent>
    </Card>
  );
}
