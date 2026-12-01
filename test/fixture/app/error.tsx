import type { ErrorPageProps } from "hamur/app";

export default function ErrorPage({ error }: { error: ErrorPageProps }) {
  return (
    <main>
      <h1>Routing error page</h1>
      <p id="error">
        {error.status} {error.message}
      </p>
    </main>
  );
}
