import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runTests } from "@vscode/test-electron";

const repo = process.cwd();
const workspace = join(mkdtempSync(join(tmpdir(), "hamur-vscode-")), "fixture");
cpSync(join(repo, "test", "fixture"), workspace, { recursive: true });

async function main(): Promise<void> {
  await runTests({
    version: "1.101.0",
    extensionDevelopmentPath: repo,
    extensionTestsPath: join(repo, "dist-test", "suite.js"),
    extensionTestsEnv: { HAMUR_TEST_DIR: join(repo, "dist-test") },
    launchArgs: [workspace, "--disable-extensions", "--disable-workspace-trust"],
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
