import { defineRouteMiddleware, redirect } from "hamur/app";

export default defineRouteMiddleware((to) => {
  if (to.query.track) return redirect("/?tracked=1");
});
