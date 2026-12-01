import { readFileSync } from "node:fs";
import * as vscode from "vscode";
import { buildTree, type Manifest, parseManifest, type TreeNode } from "./manifest.ts";
import { manifestPath } from "./workspace.ts";

const icons: Record<TreeNode["kind"], string> = {
  group: "folder",
  segment: "symbol-namespace",
  page: "file",
  server: "server",
  loader: "database",
  layout: "layout",
  middleware: "filter",
};

export class RoutesTree implements vscode.TreeDataProvider<TreeNode> {
  private readonly changed = new vscode.EventEmitter<TreeNode | undefined>();
  readonly onDidChangeTreeData = this.changed.event;
  manifest: Manifest | undefined;
  roots: TreeNode[] = [];
  view: vscode.TreeView<TreeNode> | undefined;

  constructor(private readonly root: string) {
    this.reload();
  }

  reload(): void {
    let message: string | undefined;
    this.manifest = undefined;
    this.roots = [];
    try {
      const parsed = parseManifest(readFileSync(manifestPath(this.root), "utf8"));
      if (parsed.ok) {
        this.manifest = parsed.manifest;
        this.roots = buildTree(parsed.manifest);
      } else {
        message = parsed.message;
      }
    } catch {
      message = "No .hamur/routes.json; run hamur typegen";
    }
    if (this.view) this.view.message = message;
    this.changed.fire(undefined);
  }

  getChildren(node?: TreeNode): TreeNode[] {
    return node ? node.children : this.roots;
  }

  getTreeItem(node: TreeNode): vscode.TreeItem {
    const collapsible = node.children.length === 0 ? vscode.TreeItemCollapsibleState.None : node.kind === "group" ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed;
    const item = new vscode.TreeItem(node.label, collapsible);
    item.id = node.id;
    item.description = node.description;
    item.iconPath = new vscode.ThemeIcon(icons[node.kind]);
    item.tooltip = node.file ?? node.description;
    if (node.file || node.lookup) item.command = { command: "hamur.openNode", title: "Open", arguments: [node] };
    return item;
  }
}

export async function openNode(root: string, node: TreeNode): Promise<void> {
  let uri: vscode.Uri | undefined;
  if (node.file) uri = vscode.Uri.file(`${root}/${node.file}`);
  else if (node.lookup) {
    const { dir, name } = node.lookup;
    const found = await vscode.workspace.findFiles(new vscode.RelativePattern(root, `${dir}/${name}{,.global}{,.client,.server}.*`), undefined, 1);
    uri = found[0];
    if (!uri) {
      void vscode.window.showInformationMessage(`No file found for ${node.label} ${name}`);
      return;
    }
  }
  if (uri) await vscode.window.showTextDocument(uri);
}
