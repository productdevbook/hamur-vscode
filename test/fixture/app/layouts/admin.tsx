import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children?: ReactNode }) {
  return (
    <section>
      <header>Admin layout</header>
      {children}
    </section>
  );
}
