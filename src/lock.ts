export interface DevLock {
  pid: number;
  identity?: string;
  url?: string;
  mcp?: string;
}

export function parseLock(source: string): DevLock | undefined {
  let data: unknown;
  try {
    data = JSON.parse(source);
  } catch {
    return undefined;
  }
  if (typeof data !== "object" || data === null) return undefined;
  const record = data as Record<string, unknown>;
  if (typeof record.pid !== "number" || !Number.isInteger(record.pid)) return undefined;
  return {
    pid: record.pid,
    ...(typeof record.identity === "string" ? { identity: record.identity } : {}),
    ...(typeof record.url === "string" ? { url: record.url } : {}),
    ...(typeof record.mcp === "string" ? { mcp: record.mcp } : {}),
  };
}

/** Field 22 of /proc/<pid>/stat; the command name in field 2 may hold spaces and parentheses, so count from the last ")". */
export function linuxStartTime(stat: string): string | undefined {
  const close = stat.lastIndexOf(")");
  if (close < 0) return undefined;
  return stat.slice(close + 2).split(" ")[19];
}

export interface Probe {
  kill(pid: number, signal: 0): void;
  startTime(pid: number): string | undefined;
}

export function isLive(lock: DevLock, probe: Probe): boolean {
  if (lock.pid <= 1) return false;
  try {
    probe.kill(lock.pid, 0);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EPERM") return false;
  }
  if (lock.identity === undefined) return true;
  const started = probe.startTime(lock.pid);
  return started === undefined || started === lock.identity;
}
