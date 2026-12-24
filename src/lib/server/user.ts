import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { auth } from "../auth";

/** The logged-in user, or null. For deciding what to show, not for security. */
export const getCurrentUser = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await auth.api.getSession({
      headers: getRequest().headers,
    });
    if (!session) return null;

    const { id, name } = session.user;
    return { id, name };
  },
);
