import {
  createFileRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { HostSidebar } from "@/components/lobby/host-sidebar";
import { toast } from "sonner";
import { CheckIcon, CopyIcon, LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { LOBBY_CHANGED, lobbyTopic } from "@/lib/lobby-channel";
import { supabase } from "@/lib/supabase";
import {
  joinAndGetLobby,
  setTeam,
  assignTeam,
  kickPlayer,
  leaveLobby,
} from "@/lib/server/lobby";
import { startGame } from "@/lib/server/game";
import { PlayerCard } from "@/components/lobby/player-card";
import { PlayerItem, type Player } from "@/components/lobby/player-item";
import { ErrorPage } from "@/components/error-page";
import { Page, PageHeading } from "@/components/page";
import { TeamName } from "@/components/team-name";
import { cn } from "@/lib/utils";

function KickedErrorComponent() {
  const navigate = useNavigate();
  useEffect(() => {
    toast.error("You have been kicked from this lobby");
    navigate({ to: "/home" });
  }, []);
  return null;
}

export const Route = createFileRoute("/_authed/lobby/$lobbyId")({
  validateSearch: () => ({}),
  loader: ({ params }) => joinAndGetLobby({ data: params.lobbyId }),
  errorComponent: ({ error }) => {
    if (
      error instanceof Error &&
      error.message === "You have been kicked from this lobby"
    ) {
      return <KickedErrorComponent />;
    }
    return <ErrorPage error={error} />;
  },
  component: LobbyPage,
});

function LobbyPage() {
  const { lobby, currentUserId } = Route.useLoaderData();
  const router = useRouter();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const leavingRef = useRef(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  const { numTeams, teamAssignment } = lobby.settings;
  const teams = Array.from({ length: parseInt(numTeams) }, (_, i) => i + 1);
  const isHost = lobby.hostId === currentUserId;

  const currentUser = lobby.players.find((p) => p.userId === currentUserId);

  const unassigned = lobby.players.filter((p) => p.teamNumber === null);

  useEffect(() => {
    let channel = supabase.channel(lobbyTopic(lobby.id));

    channel
      .on("broadcast", { event: LOBBY_CHANGED }, () => {
        // Refetching re-joins the lobby, so ignore updates while leaving
        if (!leavingRef.current) router.invalidate();
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ userId: string }>();
        const ids = new Set(
          Object.values(state)
            .flat()
            .map((p) => p.userId),
        );
        setOnlineUsers(ids);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && currentUser) {
          await channel.track({
            userId: currentUserId,
            name: currentUser.user.name,
          });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [lobby.id]);

  const allAssigned = unassigned.length === 0;
  const canStart = isHost && (allAssigned || teamAssignment === "random");

  const copyCode = async () => {
    await navigator.clipboard.writeText(lobby.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLeave = async () => {
    leavingRef.current = true;
    try {
      await leaveLobby({ data: lobby.code });
      navigate({ to: "/home" });
    } catch {
      leavingRef.current = false;
      toast.error("Failed to leave lobby");
    }
  };

  const handleSetTeam = async (teamNumber: number | null) => {
    await setTeam({ data: { code: lobby.code, teamNumber } });
    router.invalidate();
  };

  const handleAssignTeam = async (
    userId: string,
    teamNumber: number | null,
  ) => {
    await assignTeam({ data: { code: lobby.code, userId, teamNumber } });
    router.invalidate();
  };

  const handleKick = async (userId: string) => {
    await kickPlayer({ data: { code: lobby.code, userId } });
    router.invalidate();
  };

  const handleStartGame = async () => {
    try {
      const { gameId } = await startGame({ data: { code: lobby.code } });
      navigate({ to: "/game/$gameId", params: { gameId } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to start game");
    }
  };

  // Redirect all players when the host starts the game
  useEffect(() => {
    if (lobby.currentGameId) {
      navigate({
        to: "/game/$gameId",
        params: { gameId: lobby.currentGameId },
      });
    }
  }, [lobby.currentGameId]);

  const isRandom = teamAssignment === "random";

  const renderPlayer = (player: Player) => {
    const isYou = player.userId === currentUserId;

    let onSetTeam: ((team: number | null) => void) | undefined;
    if (teamAssignment === "self" && isYou) onSetTeam = handleSetTeam;
    if (teamAssignment === "host" && isHost) {
      onSetTeam = (team) => handleAssignTeam(player.userId, team);
    }

    return (
      <PlayerItem
        key={player.userId}
        player={player}
        isYou={isYou}
        isHost={player.userId === lobby.hostId}
        isOnline={onlineUsers.has(player.userId)}
        teams={teams}
        onSetTeam={onSetTeam}
        onKick={
          isHost && !isYou && !isRandom
            ? () => handleKick(player.userId)
            : undefined
        }
      />
    );
  };

  return (
    <Page
      className="max-w-5xl"
      actions={
        <>
          {isHost && (
            <HostSidebar
              lobbyCode={lobby.code}
              initialSettings={lobby.settings}
              onSettingsSaved={() => router.invalidate()}
            />
          )}
          <Button variant="ghost" size="sm" onClick={handleLeave}>
            <LogOutIcon data-icon="inline-start" />
            Leave
          </Button>
        </>
      }
    >
      <PageHeading
        title="Waiting Room"
        description={`${pluralise(lobby.players.length, "player")} joined`}
      >
        <Button
          variant="outline"
          size="lg"
          onClick={copyCode}
          title="Copy lobby code"
        >
          Code
          <span className="font-mono tracking-widest">{lobby.code}</span>
          {copied ? (
            <CheckIcon data-icon="inline-end" />
          ) : (
            <CopyIcon data-icon="inline-end" />
          )}
        </Button>
      </PageHeading>

      {isRandom ? (
        <PlayerCard
          title="Players"
          description="Teams will be assigned randomly when the game starts."
          players={lobby.players}
          renderPlayer={renderPlayer}
        />
      ) : (
        <>
          {unassigned.length > 0 && (
            <PlayerCard
              title="Unassigned"
              description="Everyone needs a team before the game can start."
              players={unassigned}
              renderPlayer={renderPlayer}
            />
          )}
          <div
            className={cn(
              "grid gap-4 sm:grid-cols-2",
              teams.length !== 2 && teams.length !== 4 && "lg:grid-cols-3",
            )}
          >
            {teams.map((team) => (
              <PlayerCard
                key={team}
                title={<TeamName team={team} />}
                players={lobby.players.filter((p) => p.teamNumber === team)}
                renderPlayer={renderPlayer}
              />
            ))}
          </div>
        </>
      )}

      {isHost ? (
        <Button size="lg" disabled={!canStart} onClick={handleStartGame}>
          {canStart
            ? "Start Game"
            : `${pluralise(unassigned.length, "player")} still unassigned`}
        </Button>
      ) : (
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Spinner />
          Waiting for the host to start the game…
        </p>
      )}
    </Page>
  );
}

const pluralise = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;
