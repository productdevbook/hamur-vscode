import { loadBoom } from "#server";
import { read } from "hamur/app";

export const reads = { boom: read(loadBoom) };

export default function Boom() {
  return <h1>Never</h1>;
}
