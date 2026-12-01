import { describe, expect, test } from "bun:test";
import { isLive, linuxStartTime, parseLock, type Probe } from "./lock.ts";

const alive: Probe = { kill: () => {}, startTime: () => undefined };
const dead: Probe = {
  kill: () => {
    throw Object.assign(new Error("gone"), { code: "ESRCH" });
  },
  startTime: () => undefined,
};

describe("parseLock", () => {
  test("reads pid, url and mcp", () => {
    expect(parseLock('{"version":1,"pid":42,"identity":"7","url":"http://localhost:3000/","mcp":"http://localhost:3000/_hamur/dev/mcp"}')).toEqual({
      pid: 42,
      identity: "7",
      url: "http://localhost:3000/",
      mcp: "http://localhost:3000/_hamur/dev/mcp",
    });
  });

  test("rejects a lock without a pid", () => {
    expect(parseLock("{}")).toBeUndefined();
    expect(parseLock("nope")).toBeUndefined();
  });
});

describe("isLive", () => {
  test("a living pid is live", () => {
    expect(isLive({ pid: 42 }, alive)).toBe(true);
  });

  test("a dead pid is stale", () => {
    expect(isLive({ pid: 42 }, dead)).toBe(false);
  });

  test("pid 1 and below are never live", () => {
    expect(isLive({ pid: 1 }, alive)).toBe(false);
    expect(isLive({ pid: 0 }, alive)).toBe(false);
  });

  test("EPERM means the process exists", () => {
    const probe: Probe = { kill: () => { throw Object.assign(new Error("no"), { code: "EPERM" }); }, startTime: () => undefined };
    expect(isLive({ pid: 42 }, probe)).toBe(true);
  });

  test("a reused pid with another start time is stale", () => {
    expect(isLive({ pid: 42, identity: "100" }, { ...alive, startTime: () => "200" })).toBe(false);
    expect(isLive({ pid: 42, identity: "100" }, { ...alive, startTime: () => "100" })).toBe(true);
  });
});

describe("linuxStartTime", () => {
  test("counts from the last parenthesis", () => {
    const stat = "42 (node (dev) x) S 1 42 42 0 -1 4194304 100 0 0 0 1 2 0 0 20 0 1 0 123456 1000 100";
    expect(linuxStartTime(stat)).toBe("123456");
  });
});
