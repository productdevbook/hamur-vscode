import { defineRouteMiddleware } from "hamur/app";

export default defineRouteMiddleware(() => {
  throw new Error("CLIENT_ONLY_MARKER");
});
