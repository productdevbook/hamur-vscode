import { describe, expect, test } from "bun:test";
import { buildTree, findPair, type Manifest, parseManifest, routeNodes } from "./manifest.ts";

const manifest: Manifest = {
  pages: [
    { name: "index", path: "/", file: "app/pages/index.tsx", middleware: [] },
    { name: "boom", path: "/boom", file: "app/pages/boom.tsx", loader: "app/pages/boom.load.ts", layout: "default", middleware: ["auth"] },
    { name: "nested", path: "/nested", file: "app/pages/nested.tsx", middleware: [] },
    { name: "nested-child", path: "/nested/child", file: "app/pages/nested/child.tsx", middleware: [] },
    { name: "deep", path: "/a/b/:id", file: "app/pages/a/b/[id].tsx", middleware: [] },
  ],
  server: [
    { path: "/api/z", method: "POST", file: "server/api/z.post.ts" },
    { path: "/api/a", method: "GET", file: "server/api/a.get.ts" },
  ],
};

describe("parseManifest", () => {
  test("reads version 1 and ignores unknown fields", () => {
    const parsed = parseManifest(JSON.stringify({ version: 1, extra: true, pages: [{ name: "x", path: "/x", file: "a.tsx", future: 1 }], server: [{ path: "/s", method: "GET", file: "s.ts" }] }));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.manifest.pages[0]).toEqual({ name: "x", path: "/x", file: "a.tsx", middleware: [] });
  });

  test("an unknown version carries the exact message", () => {
    const parsed = parseManifest('{"version":2,"pages":[],"server":[]}');
    expect(parsed).toMatchObject({ ok: false, reason: "version", message: "routes.json is version 2; update the Hamur extension" });
  });

  test("broken JSON is invalid", () => {
    expect(parseManifest("{").ok).toBe(false);
  });
});

describe("buildTree", () => {
  const tree = buildTree(manifest);

  test("groups pages before server routes", () => {
    expect(tree.map((node) => node.label)).toEqual(["Pages", "Server routes"]);
  });

  test("route nodes equal the manifest", () => {
    const nodes = routeNodes(tree);
    expect(nodes.filter((node) => node.kind === "page").map((node) => node.file).sort()).toEqual(manifest.pages.map((page) => page.file).sort());
    expect(nodes.filter((node) => node.kind === "server").map((node) => node.file).sort()).toEqual(manifest.server.map((route) => route.file).sort());
  });

  test("a page lists loader, layout and middleware, then its child segments", () => {
    const boom = routeNodes(tree).find((node) => node.description === "boom");
    expect(boom?.children.map((child) => [child.kind, child.description])).toEqual([["loader", "app/pages/boom.load.ts"], ["layout", "default"], ["middleware", "auth"]]);
    const nested = routeNodes(tree).find((node) => node.description === "nested");
    expect(nested?.children.map((child) => child.label)).toEqual(["child"]);
  });

  test("segments without a page nest by path", () => {
    const pages = tree[0]?.children ?? [];
    const a = pages.find((node) => node.label === "a");
    expect(a?.kind).toBe("segment");
    expect(a?.children[0]?.children[0]?.description).toBe("deep");
  });

  test("two pages on one path both get a node", () => {
    const shared = buildTree({ pages: [{ name: "shelf", path: "/shelf", file: "app/pages/shelf.tsx", middleware: [] }, { name: "shelf-index", path: "/shelf", file: "app/pages/shelf/index.tsx", middleware: [] }], server: [] });
    const shelf = shared[0]?.children[0];
    expect(shelf?.kind).toBe("segment");
    expect(shelf?.children.map((node) => node.file)).toEqual(["app/pages/shelf.tsx", "app/pages/shelf/index.tsx"]);
  });

  test("server routes are sorted by path", () => {
    expect(tree[1]?.children.map((node) => node.label)).toEqual(["/api/a", "/api/z"]);
  });

  test("an empty manifest has no groups", () => {
    expect(buildTree({ pages: [], server: [] })).toEqual([]);
  });
});

describe("findPair", () => {
  test("page to loader and back", () => {
    expect(findPair(manifest, "app/pages/boom.tsx")).toEqual({ ok: true, file: "app/pages/boom.load.ts" });
    expect(findPair(manifest, "app/pages/boom.load.ts")).toEqual({ ok: true, file: "app/pages/boom.tsx" });
  });

  test("no pair says so", () => {
    expect(findPair(manifest, "app/pages/nested.tsx")).toEqual({ ok: false, message: "No load file for app/pages/nested.tsx" });
    expect(findPair(manifest, "app/pages/x.load.ts")).toEqual({ ok: false, message: "No page for app/pages/x.load.ts" });
  });
});
