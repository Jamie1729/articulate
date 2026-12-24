import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

/** Full-height board with the Articulate header. `className` sizes the content. */
export function Page({
  actions,
  footer,
  homeLink = "/home",
  className,
  children,
}: {
  actions?: ReactNode;
  footer?: ReactNode;
  homeLink?: "/" | "/home";
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className="board flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 border-b bg-secondary px-4 py-3 sm:px-6">
        <Link
          to={homeLink}
          className="font-heading text-2xl leading-none font-bold text-primary"
        >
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
      {footer}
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
        <h1 className="text-3xl font-bold">{title}</h1>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
