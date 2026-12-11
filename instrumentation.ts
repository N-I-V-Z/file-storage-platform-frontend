import type { Instrumentation } from "next";

// Next.js sends only uncaught server errors here. Keep URLs, headers and error
// messages out of logs because they may contain share tokens or credentials.
export const onRequestError: Instrumentation.onRequestError = (
  error,
  _request,
  context,
) => {
  console.error(
    JSON.stringify({
      event: "frontend_server_error",
      route: context.routePath,
      routeType: context.routeType,
      digest:
        error &&
        typeof error === "object" &&
        "digest" in error &&
        typeof error.digest === "string"
          ? error.digest
          : undefined,
    }),
  );
};
