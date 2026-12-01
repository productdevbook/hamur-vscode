import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import * as vscode from "vscode";
import { readLiveLock } from "./workspace.ts";

export const MISSING_BINARY = "hamur is not installed in this folder; run your package manager's install";

export class Typegen implements vscode.Disposable {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running = false;
  private again = false;

  constructor(
    private readonly root: string,
    private readonly output: vscode.OutputChannel,
  ) {}

  schedule(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.run(), 500);
  }

  private async run(): Promise<void> {
    this.timer = undefined;
    if (this.running) {
      this.again = true;
      return;
    }
    if (!vscode.workspace.isTrusted) return;
    if (readLiveLock(this.root)) return;
    const binary = join(this.root, "node_modules", ".bin", process.platform === "win32" ? "hamur.cmd" : "hamur");
    if (!existsSync(binary)) {
      this.output.appendLine(MISSING_BINARY);
      return;
    }
    this.running = true;
    try {
      await new Promise<void>((resolve) => {
        this.output.appendLine("$ hamur typegen");
        const child =
          process.platform === "win32"
            ? spawn(`"${binary}" typegen`, { cwd: this.root, shell: true })
            : spawn(binary, ["typegen"], { cwd: this.root });
        child.stdout.on("data", (chunk: Buffer) => this.output.append(chunk.toString()));
        child.stderr.on("data", (chunk: Buffer) => this.output.append(chunk.toString()));
        child.on("error", (error) => {
          this.output.appendLine(`hamur typegen failed to start: ${error.message}`);
          resolve();
        });
        child.on("close", (code) => {
          this.output.appendLine(`hamur typegen exited with code ${code}`);
          resolve();
        });
      });
    } finally {
      this.running = false;
      if (this.again) {
        this.again = false;
        this.schedule();
      }
    }
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
  }
}
