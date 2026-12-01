import { defineRouteMiddleware, redirect } from "hamur/app";

export const meta = { middleware: [defineRouteMiddleware((to) => (to.query.once ? redirect("/loop?done=1") : to.query.done ? undefined : redirect("/loop")))] };

export default function Loop() {
  return <h1>Loop page</h1>;
}
