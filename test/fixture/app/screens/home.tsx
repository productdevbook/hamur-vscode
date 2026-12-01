import { Link } from "@hamur/adapter-react";

export default function Home() {
  return (
    <main>
      <h1>Routing home</h1>
      <Link to="/admin">Admin</Link>
      <Link to="/admin/x">Admin x</Link>
      <Link to="/admin/public/x">Admin public</Link>
      <Link to="/wide/x">Wide</Link>
      <Link to="/quiet/x">Quiet</Link>
    </main>
  );
}
