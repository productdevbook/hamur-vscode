import { defineRouteMiddleware, redirect } from "hamur/app";

export default defineRouteMiddleware((to) => {
  if (!to.query.user) return redirect(`/login?next=${encodeURIComponent(to.fullPath)}`);
});
