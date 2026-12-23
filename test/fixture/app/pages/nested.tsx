import { loadNested } from "#server";
import { read } from "hamur/app";
import type { ReactNode } from "react";

export const reads = { nested: read(loadNested) };

export default function Nested({ children }: { children?: ReactNode }) {
  return (
    <article>
      <h1>Parent</h1>
      {children}
    </article>
  );
}
