import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { auth } from "../auth";

/** Refuses logged-out requests. Handlers get the user as `context.user`. */
export const authMiddleware = createMiddleware({ type: "function" }).server(
  async ({ next }) => {
    const session = await auth.api.getSession({
      headers: getRequest().headers,
    });
    if (!session) throw new Error("Unauthorized");

    return next({ context: { user: session.user } });
  },
);
