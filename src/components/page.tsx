import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** Full-height page with the Articulate header. `className` sizes the content. */
export function Page({
  actions,
  className,
  children,
}: {
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3 sm:px-6">
        <Link to="/home" className="text-lg font-bold tracking-tight">
          Articulate
        </Link>
        <div className="flex items-center gap-2">{actions}</div>
      </header>
      <main
        className={cn(
          "mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8",
          className,
        )}
      >
        {children}
      </main>
    </div>
  );
}

export function PageHeading({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
