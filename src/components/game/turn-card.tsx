import type { ReactNode } from "react";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TeamName } from "@/components/team-name";

/** The main card of a turn: whose go it is, what's happening, and the controls. */
export function TurnCard({
  team,
  description,
  action,
  footer,
  children,
}: {
  team: number;
  description: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <TeamName team={team} />
        </CardTitle>
        <CardDescription>{description}</CardDescription>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="flex min-h-64 flex-1 flex-col items-center justify-center gap-3 text-center">
        {children}
      </CardContent>
      {footer && <CardFooter className="gap-3">{footer}</CardFooter>}
    </Card>
  );
}
