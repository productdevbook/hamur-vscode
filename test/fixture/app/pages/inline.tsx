import { defineRouteMiddleware, redirect } from "hamur/app";

export const meta = { middleware: [defineRouteMiddleware((to) => (to.query.go ? redirect("/bare") : undefined))] };

export default function Inline() {
  return <h1>Inline page</h1>;
}
