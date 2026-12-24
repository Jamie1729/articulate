import { createRouter } from "@tanstack/react-router";
import { ErrorPage, NotFoundPage } from "./components/error-page";
import { getCurrentUser } from "./lib/server/user";
import { routeTree } from "./routeTree.gen";

export interface RouterContext {
  getUser: () => ReturnType<typeof getCurrentUser>;
}

export function getRouter() {
  // Ask once per page load, as games refetch often. Signing in or out reloads
  // the page, and the server gets a new router for each request.
  let user: ReturnType<typeof getCurrentUser> | undefined;
  const getUser = () =>
    (user ??= getCurrentUser().catch((error) => {
      user = undefined;
      throw error;
    }));

  return createRouter({
    routeTree,
    context: { getUser },
    scrollRestoration: true,
    defaultErrorComponent: ErrorPage,
    defaultNotFoundComponent: NotFoundPage,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
