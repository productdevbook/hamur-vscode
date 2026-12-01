import { readFileSync } from "node:fs";
import * as vscode from "vscode";
import { lockPath, readLiveLock } from "./workspace.ts";

const PROVIDER_ID = "hamur.devMcp";

export function registerDevMcp(root: string): vscode.Disposable | undefined {
  const lm = (vscode as { lm?: Partial<typeof vscode.lm> }).lm;
  if (!lm?.registerMcpServerDefinitionProvider || typeof vscode.McpHttpServerDefinition !== "function") return undefined;

  const changed = new vscode.EventEmitter<void>();
  const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(root, ".hamur/dev.lock"));
  const fire = (): void => changed.fire();
  const provider = lm.registerMcpServerDefinitionProvider(PROVIDER_ID, {
    onDidChangeMcpServerDefinitions: changed.event,
    provideMcpServerDefinitions() {
      const lock = readLiveLock(root);
      if (!lock?.mcp) return [];
      try {
        return [new vscode.McpHttpServerDefinition("Hamur dev server", vscode.Uri.parse(lock.mcp), {}, versionOf(root))];
      } catch {
        return [];
      }
    },
  });
  return vscode.Disposable.from(provider, watcher, changed, watcher.onDidCreate(fire), watcher.onDidChange(fire), watcher.onDidDelete(fire));
}

function versionOf(root: string): string | undefined {
  try {
    const startedAt = (JSON.parse(readFileSync(lockPath(root), "utf8")) as { startedAt?: unknown }).startedAt;
    return typeof startedAt === "string" ? startedAt : undefined;
  } catch {
    return undefined;
  }
}
