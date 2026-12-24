import { useId, useState } from "react";
import { useForm } from "@tanstack/react-form";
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
import { lobbySettingsForm } from "./settings-form";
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
  const [kickedPlayers, setKickedPlayers] = useState<KickedPlayer[] | null>(
    null,
  );
  const [tab, setTab] = useState<"settings" | "kicked">("settings");
  const [loadingKicked, setLoadingKicked] = useState(false);

  const formId = useId();
  const form = useForm({
    ...lobbySettingsForm,
    defaultValues: initialSettings,
    onSubmit: async ({ value }) => {
      try {
        await updateLobbySettings({
          data: { code: lobbyCode, settings: value },
        });
        toast.success("Settings saved");
        onSettingsSaved();
        setOpen(false);
      } catch {
        toast.error("Failed to save settings");
      }
    },
  });

  const handleOpenChange = (next: boolean) => {
    if (next) {
      form.reset(initialSettings);
      setTab("settings");
    }
    setOpen(next);
  };

  const loadKickedPlayers = async () => {
    setLoadingKicked(true);
    try {
      const players = await getKickedPlayers({ data: { code: lobbyCode } });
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
            <form
              id={formId}
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                form.handleSubmit();
              }}
            >
              <FieldGroup>
                <FieldSet>
                  <FieldLegend>Teams</FieldLegend>
                  <FieldGroup>
                    <div className="grid grid-cols-2 gap-3">
                      <form.Field name="numTeams">
                        {(field) => (
                          <SelectField
                            label="Number of teams"
                            value={field.state.value}
                            onChange={field.handleChange}
                            options={TEAM_COUNT_OPTIONS}
                          />
                        )}
                      </form.Field>
                      <form.Field name="teamAssignment">
                        {(field) => (
                          <SelectField
                            label="Assignment"
                            value={field.state.value}
                            onChange={field.handleChange}
                            options={TEAM_ASSIGNMENT_OPTIONS}
                          />
                        )}
                      </form.Field>
                      <form.Field name="minPlayersPerTeam">
                        {(field) => (
                          <NumberField
                            label="Min per team"
                            value={field.state.value}
                            onChange={field.handleChange}
                            errors={field.state.meta.errors}
                            min={1}
                            max={20}
                          />
                        )}
                      </form.Field>
                      <form.Field name="maxPlayersPerTeam">
                        {(field) => (
                          <NumberField
                            label="Max per team"
                            value={field.state.value}
                            onChange={field.handleChange}
                            errors={field.state.meta.errors}
                            min={1}
                            max={20}
                          />
                        )}
                      </form.Field>
                    </div>
                  </FieldGroup>
                </FieldSet>
                <FieldSeparator />
                <FieldSet>
                  <FieldLegend>Turns</FieldLegend>
                  <FieldGroup>
                    <div className="grid grid-cols-2 gap-3">
                      <form.Field name="roundDuration">
                        {(field) => (
                          <NumberField
                            label="Duration (seconds)"
                            value={field.state.value}
                            onChange={field.handleChange}
                            errors={field.state.meta.errors}
                            min={10}
                            max={300}
                          />
                        )}
                      </form.Field>
                      <form.Field name="numSkips">
                        {(field) => (
                          <SelectField
                            label="Skips per round"
                            value={field.state.value}
                            onChange={field.handleChange}
                            options={SKIP_OPTIONS}
                          />
                        )}
                      </form.Field>
                    </div>
                    <form.Field name="skipBehaviour">
                      {(field) => (
                        <SelectField
                          label="Skipped cards"
                          value={field.state.value}
                          onChange={field.handleChange}
                          options={SKIP_BEHAVIOUR_OPTIONS}
                        />
                      )}
                    </form.Field>
                  </FieldGroup>
                </FieldSet>
                <FieldSeparator />
                <FieldSet>
                  <FieldLegend>Winning condition</FieldLegend>
                  <FieldGroup>
                    <form.Field name="winCondition">
                      {(field) => (
                        <SelectField
                          label="Win by"
                          value={field.state.value}
                          onChange={field.handleChange}
                          options={WIN_CONDITION_OPTIONS}
                        />
                      )}
                    </form.Field>
                    <form.Subscribe selector={(s) => s.values.winCondition}>
                      {(winCondition) =>
                        winCondition === "board" ? (
                          <form.Field name="boardSize">
                            {(field) => (
                              <NumberField
                                label="Board size"
                                value={field.state.value}
                                onChange={field.handleChange}
                                errors={field.state.meta.errors}
                                min={5}
                                max={200}
                              />
                            )}
                          </form.Field>
                        ) : (
                          <form.Field name="numRounds">
                            {(field) => (
                              <NumberField
                                label="Number of rounds"
                                value={field.state.value}
                                onChange={field.handleChange}
                                errors={field.state.meta.errors}
                                min={1}
                                max={50}
                              />
                            )}
                          </form.Field>
                        )
                      }
                    </form.Subscribe>
                  </FieldGroup>
                </FieldSet>
                <FieldSeparator />
                <FieldSet>
                  <FieldLegend>Cards</FieldLegend>
                  <FieldGroup>
                    <form.Field name="categories">
                      {(field) => (
                        <CategoriesField
                          value={field.state.value}
                          onChange={field.handleChange}
                          errors={field.state.meta.errors}
                        />
                      )}
                    </form.Field>
                    <form.Field name="allowDuplicates">
                      {(field) => (
                        <SwitchField
                          label="Allow duplicate cards"
                          value={field.state.value}
                          onChange={field.handleChange}
                        />
                      )}
                    </form.Field>
                    <form.Field name="customWords">
                      {(field) => (
                        <TextareaField
                          label="Custom words"
                          value={field.state.value}
                          onChange={field.handleChange}
                          errors={field.state.meta.errors}
                          placeholder="One word or phrase per line…"
                        />
                      )}
                    </form.Field>
                  </FieldGroup>
                </FieldSet>
              </FieldGroup>
            </form>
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
            <form.Subscribe selector={(s) => s.isSubmitting}>
              {(saving) => (
                <Button type="submit" form={formId} disabled={saving}>
                  {saving && <Spinner data-icon="inline-start" />}
                  {saving ? "Saving…" : "Save Settings"}
                </Button>
              )}
            </form.Subscribe>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
