import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isLive, linuxStartTime, parseLock, type DevLock, type Probe } from "./lock.ts";

const probe: Probe = {
  kill: (pid, signal) => process.kill(pid, signal),
  startTime(pid) {
    if (process.platform !== "linux") return undefined;
    try {
      return linuxStartTime(readFileSync(`/proc/${pid}/stat`, "utf8"));
    } catch {
      return undefined;
    }
  },
};

export const manifestPath = (root: string): string => join(root, ".hamur", "routes.json");
export const lockPath = (root: string): string => join(root, ".hamur", "dev.lock");

export function readLiveLock(root: string): DevLock | undefined {
  let source: string;
  try {
    source = readFileSync(lockPath(root), "utf8");
  } catch {
    return undefined;
  }
  const lock = parseLock(source);
  return lock && isLive(lock, probe) ? lock : undefined;
}
