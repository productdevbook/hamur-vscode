import type { ReactNode } from "react";

export default function Nested({ children }: { children?: ReactNode }) {
  return (
    <article>
      <h1>Parent</h1>
      {children}
    </article>
  );
}
