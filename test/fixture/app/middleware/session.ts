import { defineRouteMiddleware, redirect, useCookie } from "hamur/app";

export default defineRouteMiddleware((_to, _from, ctx) => {
  if (!useCookie("session", { app: ctx.app }).get()) return redirect("/login");
});
