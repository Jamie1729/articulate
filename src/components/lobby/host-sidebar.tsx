import { useState } from "react";
import { RotateCcwIcon, SettingsIcon, UserXIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  NumberField,
  SelectField,
  SwitchField,
  TextareaField,
} from "@/components/form-fields";
import { toast } from "sonner";
import {
  updateLobbySettings,
  getKickedPlayers,
  unkickPlayer,
} from "@/lib/server/lobby";
import type { LobbySettings } from "@/lib/types";
import { CategoriesField } from "./categories-field";
import {
  SKIP_BEHAVIOUR_OPTIONS,
  SKIP_OPTIONS,
  TEAM_ASSIGNMENT_OPTIONS,
  TEAM_COUNT_OPTIONS,
  WIN_CONDITION_OPTIONS,
} from "./settings-options";

type KickedPlayer = { userId: string; user: { id: string; name: string } };

interface HostSidebarProps {
  lobbyCode: string;
  initialSettings: LobbySettings;
  onSettingsSaved: () => void;
}

export function HostSidebar({
  lobbyCode,
  initialSettings,
  onSettingsSaved,
}: HostSidebarProps) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<LobbySettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [kickedPlayers, setKickedPlayers] = useState<KickedPlayer[] | null>(
    null,
  );
  const [tab, setTab] = useState<"settings" | "kicked">("settings");
  const [loadingKicked, setLoadingKicked] = useState(false);

  const set = <K extends keyof LobbySettings>(
    key: K,
    value: LobbySettings[K],
  ) => setSettings((s) => ({ ...s, [key]: value }));

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setSettings(initialSettings);
      setTab("settings");
    }
    setOpen(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateLobbySettings({ data: { code: lobbyCode, settings } });
      toast.success("Settings saved");
      onSettingsSaved();
      setOpen(false);
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const loadKickedPlayers = async () => {
    setLoadingKicked(true);
    try {
      const players = await getKickedPlayers({ data: lobbyCode });
      setKickedPlayers(players);
    } catch {
      toast.error("Failed to load kicked players");
    } finally {
      setLoadingKicked(false);
    }
  };

  const handleUnkick = async (userId: string) => {
    try {
      await unkickPlayer({ data: { code: lobbyCode, userId } });
      setKickedPlayers(
        (prev) => prev?.filter((p) => p.userId !== userId) ?? null,
      );
      toast.success("Player unkicked");
      onSettingsSaved();
    } catch {
      toast.error("Failed to unkick player");
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        <SettingsIcon data-icon="inline-start" />
        Settings
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Host Controls</SheetTitle>
          <SheetDescription>
            Change the settings or let someone back in.
          </SheetDescription>
        </SheetHeader>
        <Tabs
          value={tab}
          className="min-h-0 flex-1"
          onValueChange={(v) => {
            if (v === "kicked" && kickedPlayers === null) loadKickedPlayers();
            setTab(v as "settings" | "kicked");
          }}
        >
          <TabsList className="mx-4 w-auto">
            <TabsTrigger value="settings">
              <SettingsIcon /> Settings
            </TabsTrigger>
            <TabsTrigger value="kicked">
              <UserXIcon /> Kicked Players
            </TabsTrigger>
          </TabsList>
          <TabsContent value="settings" className="overflow-y-auto p-4">
            <FieldGroup>
              <FieldSet>
                <FieldLegend>Teams</FieldLegend>
                <FieldGroup>
                  <div className="grid grid-cols-2 gap-3">
                    <SelectField
                      label="Number of teams"
                      value={settings.numTeams}
                      onChange={(v) => set("numTeams", v)}
                      options={TEAM_COUNT_OPTIONS}
                    />
                    <SelectField
                      label="Assignment"
                      value={settings.teamAssignment}
                      onChange={(v) => set("teamAssignment", v)}
                      options={TEAM_ASSIGNMENT_OPTIONS}
                    />
                    <NumberField
                      label="Min per team"
                      value={settings.minPlayersPerTeam}
                      onChange={(v) => set("minPlayersPerTeam", v)}
                      min={1}
                    />
                    <NumberField
                      label="Max per team"
                      value={settings.maxPlayersPerTeam}
                      onChange={(v) => set("maxPlayersPerTeam", v)}
                      min={1}
                    />
                  </div>
                </FieldGroup>
              </FieldSet>
              <FieldSeparator />
              <FieldSet>
                <FieldLegend>Turns</FieldLegend>
                <FieldGroup>
                  <div className="grid grid-cols-2 gap-3">
                    <NumberField
                      label="Duration (seconds)"
                      value={settings.roundDuration}
                      onChange={(v) => set("roundDuration", v)}
                      min={10}
                    />
                    <SelectField
                      label="Skips per round"
                      value={settings.numSkips}
                      onChange={(v) => set("numSkips", v)}
                      options={SKIP_OPTIONS}
                    />
                  </div>
                  <SelectField
                    label="Skipped cards"
                    value={settings.skipBehaviour}
                    onChange={(v) => set("skipBehaviour", v)}
                    options={SKIP_BEHAVIOUR_OPTIONS}
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSeparator />
              <FieldSet>
                <FieldLegend>Winning condition</FieldLegend>
                <FieldGroup>
                  <SelectField
                    label="Win by"
                    value={settings.winCondition}
                    onChange={(v) => set("winCondition", v)}
                    options={WIN_CONDITION_OPTIONS}
                  />
                  {settings.winCondition === "board" ? (
                    <NumberField
                      label="Board size"
                      value={settings.boardSize}
                      onChange={(v) => set("boardSize", v)}
                      min={5}
                    />
                  ) : (
                    <NumberField
                      label="Number of rounds"
                      value={settings.numRounds}
                      onChange={(v) => set("numRounds", v)}
                      min={1}
                    />
                  )}
                </FieldGroup>
              </FieldSet>
              <FieldSeparator />
              <FieldSet>
                <FieldLegend>Cards</FieldLegend>
                <FieldGroup>
                  <CategoriesField
                    value={settings.categories}
                    onChange={(v) => set("categories", v)}
                  />
                  <SwitchField
                    label="Allow duplicate cards"
                    value={settings.allowDuplicates}
                    onChange={(v) => set("allowDuplicates", v)}
                  />
                  <TextareaField
                    label="Custom words"
                    value={settings.customWords}
                    onChange={(v) => set("customWords", v)}
                    placeholder="One word or phrase per line…"
                  />
                </FieldGroup>
              </FieldSet>
            </FieldGroup>
          </TabsContent>
          <TabsContent value="kicked" className="overflow-y-auto p-4">
            {loadingKicked && <Spinner className="mx-auto" />}
            {!loadingKicked && kickedPlayers?.length === 0 && (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <UserXIcon />
                  </EmptyMedia>
                  <EmptyTitle>No kicked players</EmptyTitle>
                  <EmptyDescription>
                    Anyone you kick will show up here.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            {!loadingKicked && kickedPlayers && kickedPlayers.length > 0 && (
              <ItemGroup>
                {kickedPlayers.map((p) => (
                  <Item
                    key={p.userId}
                    role="listitem"
                    variant="outline"
                    size="xs"
                  >
                    <ItemContent>
                      <ItemTitle>{p.user.name}</ItemTitle>
                    </ItemContent>
                    <ItemActions>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleUnkick(p.userId)}
                      >
                        <RotateCcwIcon data-icon="inline-start" />
                        Unkick
                      </Button>
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            )}
          </TabsContent>
        </Tabs>
        {tab === "settings" && (
          <SheetFooter>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Spinner data-icon="inline-start" />}
              {saving ? "Saving…" : "Save Settings"}
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
