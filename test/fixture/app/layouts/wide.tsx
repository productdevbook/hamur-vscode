import type { ReactNode } from "react";

export default function WideLayout({ children }: { children?: ReactNode }) {
  return (
    <main>
      <header>Wide layout</header>
      {children}
    </main>
  );
}
