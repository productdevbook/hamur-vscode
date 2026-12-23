/** A read of a page or its layout; `file` declares it, `handler` is `pages/boom.ts#loadBoom` below `server/`, or the name of a function of `app/`. */
export interface PageRead {
  name: string;
  file: string;
  handler: string;
}

export interface PageRoute {
  name: string;
  path: string;
  file: string;
  reads: PageRead[];
  layout?: string;
  middleware: string[];
}

export interface ServerRoute {
  path: string;
  method: string;
  file: string;
}

export interface Manifest {
  pages: PageRoute[];
  server: ServerRoute[];
}

export type ParsedManifest =
  | { ok: true; manifest: Manifest }
  | { ok: false; reason: "version"; version: unknown; message: string }
  | { ok: false; reason: "invalid"; message: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string" && value.length > 0;

export function parseManifest(source: string): ParsedManifest {
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch {
    return { ok: false, reason: "invalid", message: ".hamur/routes.json is not valid JSON; run hamur typegen" };
  }
  if (!isRecord(data)) return { ok: false, reason: "invalid", message: ".hamur/routes.json is not an object; run hamur typegen" };
  if (data.version !== 1) {
    return { ok: false, reason: "version", version: data.version, message: `routes.json is version ${String(data.version)}; update the Hamur extension` };
  }
  const pages: PageRoute[] = [];
  for (const entry of Array.isArray(data.pages) ? data.pages : []) {
    if (!isRecord(entry) || !text(entry.path) || !text(entry.file)) continue;
    pages.push({
      name: typeof entry.name === "string" ? entry.name : entry.path,
      path: entry.path,
      file: entry.file,
      reads: (Array.isArray(entry.reads) ? entry.reads : []).flatMap((read): PageRead[] =>
        isRecord(read) && text(read.name) && text(read.file) && text(read.handler) ? [{ name: read.name, file: read.file, handler: read.handler }] : []),
      ...(text(entry.layout) ? { layout: entry.layout } : {}),
      middleware: Array.isArray(entry.middleware) ? entry.middleware.filter(text) : [],
    });
  }
  const server: ServerRoute[] = [];
  for (const entry of Array.isArray(data.server) ? data.server : []) {
    if (!isRecord(entry) || !text(entry.path) || !text(entry.file)) continue;
    server.push({ path: entry.path, method: typeof entry.method === "string" ? entry.method : "ALL", file: entry.file });
  }
  return { ok: true, manifest: { pages, server } };
}

export type NodeKind = "group" | "segment" | "page" | "server" | "read" | "layout" | "middleware";

export interface TreeNode {
  id: string;
  kind: NodeKind;
  label: string;
  description?: string;
  file?: string;
  lookup?: { dir: string; name: string };
  children: TreeNode[];
}

interface Segment {
  label: string;
  path: string;
  pages: PageRoute[];
  children: Map<string, Segment>;
}

const byLabel = (a: { label: string }, b: { label: string }): number => (a.label < b.label ? -1 : a.label > b.label ? 1 : 0);

function handlerFile({ handler }: PageRead): string | undefined {
  const at = handler.indexOf("#");
  return at === -1 ? undefined : `server/${handler.slice(0, at)}`;
}

function details(page: PageRoute): TreeNode[] {
  const nodes: TreeNode[] = [];
  const id = `page:${page.name}`;
  for (const read of page.reads) {
    const file = handlerFile(read);
    nodes.push({ id: `${id}:read:${read.file}:${read.name}`, kind: "read", label: "read", description: `${read.name}: ${read.handler}`, ...(file ? { file } : {}), children: [] });
  }
  if (page.layout) nodes.push({ id: `${id}:layout`, kind: "layout", label: "layout", description: page.layout, lookup: { dir: "app/layouts", name: page.layout }, children: [] });
  for (const name of page.middleware) {
    nodes.push({ id: `${id}:middleware:${name}`, kind: "middleware", label: "middleware", description: name, lookup: { dir: "app/middleware", name }, children: [] });
  }
  return nodes;
}

function pageNode(segment: Segment, page: PageRoute, children: TreeNode[]): TreeNode {
  return { id: `page:${page.name}`, kind: "page", label: segment.label, description: page.name, file: page.file, children: [...details(page), ...children] };
}

function segmentNode(segment: Segment): TreeNode {
  const children = [...segment.children.values()].map(segmentNode).sort(byLabel);
  const [only, ...more] = segment.pages;
  if (only && more.length === 0) return pageNode(segment, only, children);
  const pages = segment.pages.map((page) => pageNode(segment, page, []));
  return { id: `segment:${segment.path}`, kind: "segment", label: segment.label, children: [...pages, ...children] };
}

export function buildTree(manifest: Manifest): TreeNode[] {
  const root: Segment = { label: "", path: "", pages: [], children: new Map() };
  for (const page of manifest.pages) {
    const parts = page.path.split("/").filter(Boolean);
    let at = root;
    if (parts.length === 0) {
      const index: Segment = at.children.get("") ?? { label: "/", path: "/", pages: [], children: new Map() };
      index.pages.push(page);
      at.children.set("", index);
      continue;
    }
    for (const part of parts) {
      const path = `${at.path}/${part}`;
      let next = at.children.get(part);
      if (!next) {
        next = { label: part, path, pages: [], children: new Map() };
        at.children.set(part, next);
      }
      at = next;
    }
    at.pages.push(page);
  }
  const pages = [...root.children.values()].map(segmentNode).sort(byLabel);
  const server: TreeNode[] = manifest.server
    .map((route): TreeNode => ({ id: `server:${route.method}:${route.path}`, kind: "server", label: route.path, description: route.method, file: route.file, children: [] }))
    .sort((a, b) => byLabel(a, b) || byLabel({ label: a.description ?? "" }, { label: b.description ?? "" }));
  const groups: TreeNode[] = [];
  if (pages.length) groups.push({ id: "group:pages", kind: "group", label: "Pages", children: pages });
  if (server.length) groups.push({ id: "group:server", kind: "group", label: "Server routes", children: server });
  return groups;
}

export function routeNodes(nodes: TreeNode[]): TreeNode[] {
  const found: TreeNode[] = [];
  const walk = (list: TreeNode[]): void => {
    for (const node of list) {
      if (node.kind === "page" || node.kind === "server") found.push(node);
      walk(node.children);
    }
  };
  walk(nodes);
  return found;
}

export interface Target {
  label: string;
  file: string;
}

export type Targets = { ok: true; targets: Target[] } | { ok: false; message: string };

/** The handlers the reads of a page or a layout name, or the pages and layouts that read a handler of the file. */
export function findTargets(manifest: Manifest, file: string): Targets {
  const reads = manifest.pages.flatMap((page) => page.reads);
  const targets = new Map<string, Target>();
  for (const read of reads) {
    const handler = handlerFile(read);
    if (!handler) continue;
    if (read.file === file) targets.set(read.handler, { label: read.handler, file: handler });
    if (handler === file) targets.set(read.file, { label: read.file, file: read.file });
  }
  if (targets.size) return { ok: true, targets: [...targets.values()] };
  return { ok: false, message: `No handler and no page to open from ${file}` };
}
