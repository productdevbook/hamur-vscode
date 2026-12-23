import { loadNestedChild } from "#server";
import { read } from "hamur/app";

export const reads = { child: read(loadNestedChild) };

export default function Child() {
  return <p>Child</p>;
}
