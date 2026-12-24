import { createFileRoute, Link } from "@tanstack/react-router";
import { CategoryTile } from "@/components/category-tile";
import { Page, PageHeading } from "@/components/page";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GameCategory } from "@/lib/types";

export const Route = createFileRoute("/rules")({
  component: RulesPage,
});

const BASICS = [
  "Split into two or more teams. The more players the better.",
  "One player describes — the rest of the team guesses.",
  "The describer draws a card and has 30 seconds to get their team to say as many words as possible.",
  "You cannot say the word itself, any part of it, or rhyme with it.",
  "For each correct guess your team moves forward one space on the board.",
  "The first team to reach the end wins.",
];

const CATEGORIES: { name: GameCategory; description: string }[] = [
  {
    name: "Object",
    description: "Describe a physical thing — anything you can touch or see.",
  },
  {
    name: "Nature",
    description: "Animals, plants, weather, geography — the natural world.",
  },
  { name: "Random", description: "Could be anything. Stay sharp." },
  {
    name: "Person",
    description:
      "Real or fictional — describe the person without saying their name.",
  },
  {
    name: "Action",
    description: "A verb or activity — describe what someone does.",
  },
  {
    name: "World",
    description: "Countries, cities, landmarks — places on the map.",
  },
];

const FORBIDDEN = [
  "Say the word or any part of it",
  'Rhyme with the word ("sounds like…")',
  "Spell out the word",
  "Use gestures — words only",
  "Pass on a card",
];

function RulesPage() {
  return (
    <Page homeLink="/" className="max-w-2xl">
      <PageHeading
        title="How to Play"
        description="Describe as many words as you can before the timer runs out."
      />

      <Card>
        <CardHeader>
          <CardTitle>The Basics</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:font-bold">
            {BASICS.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <h2 className="text-xl font-bold">Categories</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {CATEGORIES.map(({ name, description }) => (
          <Card key={name} size="sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CategoryTile category={name} />
                {name}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Things you cannot do</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {FORBIDDEN.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Button
        size="lg"
        className="self-center"
        nativeButton={false}
        render={<Link to="/home" />}
      >
        Play Now
      </Button>
    </Page>
  );
}
