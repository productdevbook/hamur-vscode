import { loadSecret } from "#server";
import { read } from "hamur/app";

export const reads = { secret: read(loadSecret) };

export const meta = { middleware: ["auth"] };

export default function Secret() {
  return <h1>Secret page</h1>;
}
