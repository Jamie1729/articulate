import type { ReactNode } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { createLobby } from "@/lib/server/lobby";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import {
  NumberField,
  RadioField,
  SelectField,
  SliderField,
  SwitchField,
  TextareaField,
} from "@/components/form-fields";
import { Page, PageHeading } from "@/components/page";
import { CategoriesField } from "@/components/lobby/categories-field";
import {
  SKIP_BEHAVIOUR_OPTIONS,
  SKIP_OPTIONS,
  TEAM_ASSIGNMENT_OPTIONS,
  TEAM_COUNT_OPTIONS,
  WIN_CONDITION_OPTIONS,
} from "@/components/lobby/settings-options";

export const Route = createFileRoute("/_authed/lobby/create")({
  validateSearch: () => ({}),
  component: CreateLobbyPage,
});

const DEFAULTS = {
  numTeams: "2",
  teamAssignment: "random" as "random" | "host" | "self",
  minPlayersPerTeam: 2,
  maxPlayersPerTeam: 8,
  roundDuration: 30,
  numSkips: "0",
  skipBehaviour: "back" as "back" | "discard",
  winCondition: "board" as "board" | "rounds",
  boardSize: 40,
  numRounds: 5,
  categories: {
    Object: true,
    Nature: true,
    Random: true,
    Person: true,
    Action: true,
    World: true,
  },
  customWords: "",
  allowDuplicates: false,
};

function CreateLobbyPage() {
  const navigate = useNavigate();

  const form = useForm({
    defaultValues: DEFAULTS,
    onSubmit: async ({ value }) => {
      const { code } = await createLobby({ data: value });
      navigate({ to: "/lobby/$lobbyId", params: { lobbyId: code } });
    },
  });

  return (
    <Page className="max-w-2xl">
      <PageHeading
        title="Create Lobby"
        description="Configure your game settings"
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
        className="flex flex-col gap-6"
      >
        <SettingsCard
          title="Teams"
          description="Set up how players are divided into teams"
        >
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
              <RadioField
                label="Team assignment"
                value={field.state.value}
                onChange={field.handleChange}
                options={TEAM_ASSIGNMENT_OPTIONS}
              />
            )}
          </form.Field>
          <div className="grid grid-cols-2 gap-4">
            <form.Field name="minPlayersPerTeam">
              {(field) => (
                <NumberField
                  label="Min players per team"
                  value={field.state.value}
                  onChange={field.handleChange}
                  min={1}
                  max={10}
                />
              )}
            </form.Field>
            <form.Field name="maxPlayersPerTeam">
              {(field) => (
                <NumberField
                  label="Max players per team"
                  value={field.state.value}
                  onChange={field.handleChange}
                  min={1}
                  max={20}
                />
              )}
            </form.Field>
          </div>
        </SettingsCard>
        <SettingsCard
          title="Turns"
          description="Control the pace of each round"
        >
          <form.Field name="roundDuration">
            {(field) => (
              <SliderField
                label="Round duration"
                value={field.state.value}
                onChange={field.handleChange}
                unit="seconds"
                min={15}
                max={120}
                step={5}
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
          <form.Subscribe selector={(s) => s.values.numSkips}>
            {(numSkips) =>
              numSkips !== "0" && (
                <form.Field name="skipBehaviour">
                  {(field) => (
                    <RadioField
                      label="Skipped cards"
                      value={field.state.value}
                      onChange={field.handleChange}
                      options={SKIP_BEHAVIOUR_OPTIONS}
                    />
                  )}
                </form.Field>
              )
            }
          </form.Subscribe>
        </SettingsCard>
        <SettingsCard
          title="Winning condition"
          description="Decide how the game ends"
        >
          <form.Field name="winCondition">
            {(field) => (
              <RadioField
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
                    <SliderField
                      label="Board size"
                      value={field.state.value}
                      onChange={field.handleChange}
                      unit="spaces"
                      min={20}
                      max={80}
                      step={5}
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
                      min={1}
                      max={20}
                    />
                  )}
                </form.Field>
              )
            }
          </form.Subscribe>
        </SettingsCard>
        <SettingsCard
          title="Cards"
          description="Choose which categories to include and add your own words"
        >
          <form.Field name="categories">
            {(field) => (
              <CategoriesField
                value={field.state.value}
                onChange={field.handleChange}
              />
            )}
          </form.Field>
          <form.Field name="allowDuplicates">
            {(field) => (
              <SwitchField
                label="Allow duplicate cards"
                value={field.state.value}
                onChange={field.handleChange}
                description="The same word may appear more than once per session"
              />
            )}
          </form.Field>
          <form.Field name="customWords">
            {(field) => (
              <TextareaField
                label="Custom words"
                value={field.state.value}
                onChange={field.handleChange}
                description="One word or phrase per line, added to the deck alongside standard cards"
                placeholder={
                  "Quantum entanglement\nSteve Irwin\nThe Eiffel Tower"
                }
                rows={5}
              />
            )}
          </form.Field>
        </SettingsCard>
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" size="lg" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {isSubmitting ? "Creating lobby…" : "Create Lobby"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </Page>
  );
}

function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>{children}</FieldGroup>
      </CardContent>
    </Card>
  );
}
