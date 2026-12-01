import type { ReactNode } from "react";

export default function Shelf({ children }: { children?: ReactNode }) {
  return (
    <div>
      <h1>Shelf</h1>
      {children}
    </div>
  );
}
