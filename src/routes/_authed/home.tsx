import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Page, PageHeading } from "@/components/page";
import { LogOutIcon } from "lucide-react";

export const Route = createFileRoute("/_authed/home")({
  component: HomePage,
});

function HomePage() {
  const { auth } = Route.useRouteContext();
  const navigate = useNavigate();
  const [lobbyCode, setLobbyCode] = useState("");

  const handleSignOut = async () => {
    await authClient.signOut();
    window.location.href = "/";
  };

  const joinLobby = () =>
    navigate({ to: "/lobby/$lobbyId", params: { lobbyId: lobbyCode } });

  return (
    <Page
      className="max-w-2xl"
      actions={
        <>
          <span className="text-sm text-muted-foreground">
            {auth?.user?.name}
          </span>
          <Button variant="ghost" size="sm" onClick={handleSignOut}>
            <LogOutIcon data-icon="inline-start" />
            Sign Out
          </Button>
        </>
      }
    >
      <PageHeading
        title={`Welcome back, ${auth?.user?.name?.split(" ")[0]}`}
        description="Ready to play?"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex-1 content-start">
            <CardTitle>Create a lobby</CardTitle>
            <CardDescription>
              Start a new game and share the code with friends
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              className="w-full"
              onClick={() => navigate({ to: "/lobby/create" })}
            >
              Create Lobby
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Join a lobby</CardTitle>
            <CardDescription>Enter the code from your host</CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              aria-label="Lobby code"
              placeholder="Enter code…"
              value={lobbyCode}
              onChange={(e) => setLobbyCode(e.target.value.toUpperCase())}
              maxLength={6}
              className="text-center font-mono tracking-widest"
            />
          </CardContent>
          <CardFooter>
            <Button
              className="w-full"
              disabled={lobbyCode.length < 4}
              onClick={joinLobby}
            >
              Join
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Placeholder until stats are recorded */}
      <h2 className="text-lg font-semibold">Your Stats</h2>
      <div className="grid grid-cols-3 gap-4">
        {["Games Played", "Wins", "Words Described"].map((stat) => (
          <Card key={stat} size="sm">
            <CardHeader>
              <CardDescription>{stat}</CardDescription>
              <CardTitle>—</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    </Page>
  );
}
