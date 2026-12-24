import type { ReactNode } from "react";
import {
  Link,
  useLocation,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { CircleAlertIcon } from "lucide-react";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

/** Errors from the server functions that load pages, in the player's words. */
const MESSAGES: Record<string, { title: string; description: string }> = {
  "You're not in this lobby": {
    title: "You're not in this game",
    description: "Only players in the lobby can see it.",
  },
  "Game not found": {
    title: "Game not found",
    description: "Check the link, or ask the host for a new one.",
  },
  "Lobby not found": {
    title: "Lobby not found",
    description: "Check the code, or ask the host for a new one.",
  },
};

export function ErrorPage({ error }: Pick<ErrorComponentProps, "error">) {
  const router = useRouter();
  const redirect = useLocation({ select: (location) => location.href });

  if (error.message === "Unauthorized") {
    return (
      <MessagePage
        title="Sign in to continue"
        description="You need an account to join a lobby or play."
      >
        <Button
          nativeButton={false}
          // Reload, so an expired session is noticed
          render={<Link to="/login" search={{ redirect }} reloadDocument />}
        >
          Sign in
        </Button>
      </MessagePage>
    );
  }

  const known = MESSAGES[error.message];
  if (known) {
    return (
      <MessagePage {...known}>
        <HomeButton />
      </MessagePage>
    );
  }

  return (
    <MessagePage
      title="Something went wrong"
      description="Try again, or head home and start over."
    >
      <Button onClick={() => router.invalidate()}>Try again</Button>
      <HomeButton variant="outline" />
    </MessagePage>
  );
}

export function NotFoundPage() {
  return (
    <MessagePage
      title="Page not found"
      description="There's nothing at this address."
    >
      <HomeButton />
    </MessagePage>
  );
}

function HomeButton({ variant }: { variant?: "outline" }) {
  return (
    <Button variant={variant} nativeButton={false} render={<Link to="/home" />}>
      Go home
    </Button>
  );
}

function MessagePage({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Page>
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleAlertIcon />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{children}</EmptyContent>
      </Empty>
    </Page>
  );
}
