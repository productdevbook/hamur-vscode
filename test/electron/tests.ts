import * as assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as vscode from "vscode";
import type { HamurExtensionApi } from "../../src/extension.ts";
import { type Manifest, parseManifest, routeNodes } from "../../src/manifest.ts";

const root = (): string => {
  const folder = vscode.workspace.workspaceFolders?.[0];
  assert.ok(folder, "the fixture is open");
  return folder.uri.fsPath;
};

async function until(check: () => boolean, what: string): Promise<void> {
  for (let i = 0; i < 100; i++) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.fail(`timed out waiting for ${what}`);
}

async function open(file: string): Promise<void> {
  await vscode.window.showTextDocument(vscode.Uri.file(join(root(), file)));
}

const activeFile = (): string => vscode.window.activeTextEditor?.document.uri.fsPath.slice(root().length + 1).split("\\").join("/") ?? "";

describe("Hamur extension", () => {
  let api: HamurExtensionApi;
  let manifest: Manifest;
  const manifestFile = (): string => join(root(), ".hamur", "routes.json");
  let original = "";

  before(async () => {
    const extension = vscode.extensions.getExtension<HamurExtensionApi>("hamur.hamur-vscode");
    assert.ok(extension, "extension hamur.hamur-vscode is installed");
    api = await extension.activate();
    original = readFileSync(manifestFile(), "utf8");
    const parsed = parseManifest(original);
    assert.ok(parsed.ok, "the fixture manifest is version 1");
    manifest = parsed.manifest;
  });

  it("lists the pages and server routes of routes.json", () => {
    const nodes = routeNodes(api.tree.roots);
    assert.deepEqual(
      nodes.filter((node) => node.kind === "page").map((node) => node.file).sort(),
      manifest.pages.map((page) => page.file).sort(),
    );
    assert.deepEqual(
      nodes.filter((node) => node.kind === "server").map((node) => `${node.description} ${node.label}`).sort(),
      manifest.server.map((route) => `${route.method} ${route.path}`).sort(),
    );
    assert.equal(manifest.pages.length, 19);
    assert.equal(manifest.server.length, 1);
  });

  it("moves between a page and the handler it reads", async () => {
    await open("app/pages/boom.tsx");
    await vscode.commands.executeCommand("hamur.goToHandlerOrPage");
    assert.equal(activeFile(), "server/pages/boom.ts");
    await vscode.commands.executeCommand("hamur.goToHandlerOrPage");
    assert.equal(activeFile(), "app/pages/boom.tsx");
  });

  it("stays on the file when it reads nothing", async () => {
    await open("app/pages/bare.tsx");
    await vscode.commands.executeCommand("hamur.goToHandlerOrPage");
    assert.equal(activeFile(), "app/pages/bare.tsx");
  });

  it("shows the version message and no tree for a version 2 manifest", async () => {
    writeFileSync(manifestFile(), JSON.stringify({ version: 2, pages: [], server: [] }));
    try {
      await until(() => api.tree.view?.message === "routes.json is version 2; update the Hamur extension", "the version message");
      assert.deepEqual(api.tree.roots, []);
    } finally {
      writeFileSync(manifestFile(), original);
    }
    await until(() => api.tree.view?.message === undefined && api.tree.roots.length > 0, "the tree to come back");
  });
});
