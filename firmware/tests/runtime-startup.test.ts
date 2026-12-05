import { expect, test } from "bun:test";
import { join } from "node:path";

test("the first refresh can show an eligible agenda or fall back at the startup deadline", () => {
  const result = Bun.spawnSync(["g++", "-std=c++11", "-I", join(import.meta.dir, ".."), "-x", "c++", "-fsyntax-only", "-"], {
    stdin: Buffer.from(`
      #include "runtime-startup.h"
      using namespace dailymum;
      constexpr uint64_t boot = 1500;
      constexpr uint64_t deadline = boot + startupWindowMs;
      static_assert(startupWindowMs == 45000, "offline wait is bounded");
      static_assert(!startupMayRefresh(boot, deadline, false, false), "do not show safe before Wi-Fi");
      static_assert(!startupMayRefresh(boot + 1, deadline, true, false), "wait for the initial network attempt");
      static_assert(startupMayRefresh(boot + 25000, deadline, true, true), "show agenda before timeout");
      static_assert(!startupMayRefresh(deadline - 1, deadline, false, true), "no eligible agenda yet");
      static_assert(startupMayRefresh(deadline, deadline, false, false), "safe even if the network is stalled");
      static_assert(startupMayRefresh(deadline, deadline, true, false), "usable cached agenda at timeout");
    `),
    stderr: "pipe",
  });
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
});
