import { defineRouteMiddleware, redirect } from "hamur/app";

export default defineRouteMiddleware((to) => {
  if (to.query.legacy) return redirect("/", 301);
});
