import { existsSync } from "node:fs";
import { join } from "node:path";
import * as vscode from "vscode";
import { findPair, type TreeNode } from "./manifest.ts";
import { registerDevMcp } from "./mcp.ts";
import { openNode, RoutesTree } from "./tree.ts";
import { Typegen } from "./typegen.ts";
import { manifestPath } from "./workspace.ts";

export interface HamurExtensionApi {
  tree: RoutesTree;
}

const WATCHED = "{app/pages,app/layouts,server}/**";

export function activate(context: vscode.ExtensionContext): HamurExtensionApi | undefined {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return undefined;
  const root = folder.uri.fsPath;
  const active = existsSync(manifestPath(root)) || existsSync(join(root, "hamur.config.ts"));
  void vscode.commands.executeCommand("setContext", "hamur.active", active);

  const output = vscode.window.createOutputChannel("Hamur");
  const tree = new RoutesTree(root);
  const view = vscode.window.createTreeView("hamur.routes", { treeDataProvider: tree });
  tree.view = view;
  tree.reload();

  const manifestWatcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(root, ".hamur/routes.json"));
  const reload = (): void => tree.reload();

  const typegen = new Typegen(root, output);
  const sources = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(root, WATCHED));
  const run = (): void => typegen.schedule();

  context.subscriptions.push(
    output,
    view,
    manifestWatcher,
    manifestWatcher.onDidCreate(reload),
    manifestWatcher.onDidChange(reload),
    manifestWatcher.onDidDelete(reload),
    typegen,
    sources,
    sources.onDidCreate(run),
    sources.onDidChange(run),
    sources.onDidDelete(run),
    vscode.commands.registerCommand("hamur.openNode", (node: TreeNode) => openNode(root, node)),
    vscode.commands.registerCommand("hamur.goToLoadOrPage", () => goToLoadOrPage(root, tree)),
  );

  const mcp = registerDevMcp(root);
  if (mcp) context.subscriptions.push(mcp);
  return { tree };
}

async function goToLoadOrPage(root: string, tree: RoutesTree): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    void vscode.window.showInformationMessage("Open a page or load file first");
    return;
  }
  if (!tree.manifest) {
    void vscode.window.showInformationMessage(tree.view?.message ?? "No .hamur/routes.json; run hamur typegen");
    return;
  }
  const relative = editor.document.uri.fsPath.slice(root.length + 1).split("\\").join("/");
  const pair = findPair(tree.manifest, relative);
  if (!pair.ok) {
    void vscode.window.showInformationMessage(pair.message);
    return;
  }
  await vscode.window.showTextDocument(vscode.Uri.file(join(root, pair.file)));
}

export function deactivate(): void {}
