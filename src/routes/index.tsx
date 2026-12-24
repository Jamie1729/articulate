import { createFileRoute, Link } from "@tanstack/react-router";
import { BoardWheel } from "@/components/board-wheel";
import { Footer } from "@/components/footer";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => ({ user: await context.getUser() }),
  component: LandingPage,
});

function LandingPage() {
  const { user } = Route.useRouteContext();

  return (
    <Page
      homeLink="/"
      className="items-center justify-center"
      footer={<Footer />}
      actions={
        user ? (
          <span className="text-sm">Playing as {user.name}</span>
        ) : (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link to="/login" search={{ redirect: "/home" }} />}
          >
            Sign In
          </Button>
        )
      }
    >
      <BoardWheel>
        <h1 className="text-[9cqi] leading-none font-bold text-primary text-shadow-lg">
          Articulate
        </h1>
        <p className="mt-[2cqi] text-[3cqi] leading-tight text-balance">
          The fast-talking description game
        </p>
      </BoardWheel>
      <p className="text-center text-lg text-balance">
        Describe the word. Don't say it. Beat the clock.
      </p>
      {/* Logged-out players are sent to sign in first */}
      <Button size="lg" nativeButton={false} render={<Link to="/home" />}>
        Play Now
      </Button>
    </Page>
  );
}
