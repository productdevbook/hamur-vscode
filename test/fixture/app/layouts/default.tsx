import type { ReactNode } from "react";

export default function DefaultLayout({ children }: { children?: ReactNode }) {
  return (
    <div>
      <header>Default layout</header>
      {children}
    </div>
  );
}
