import { rename } from "node:fs/promises";
import { join } from "node:path";
import { configFrom, workerAction } from "../../publisher";

type Reply = { status: number; body: string } | { error: string };
// The parent supplies synthetic Calendar and Drive responses in a temporary directory.
const replyDir = Bun.argv[4];
let nextRequest = 0;
const now = Date.parse(Bun.argv[3]);
globalThis.Date = new Proxy(Date, {
  construct: (target, args) => Reflect.construct(target, args.length ? args : [now]),
  get: (target, property, receiver) => property === "now" ? () => now : Reflect.get(target, property, receiver),
});
const fetcher: typeof fetch = Object.assign(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  const body = init?.body;
  const index = nextRequest++;
  const requestPath = join(replyDir, `request-${index}.json`);
  await Bun.write(requestPath + ".tmp", JSON.stringify({
    url: String(input), method: init?.method, headers: Object.fromEntries(new Headers(init?.headers)),
    redirect: init?.redirect, form: body instanceof URLSearchParams ? body.toString() : undefined,
    bytes: body instanceof Uint8Array ? Buffer.from(body).toString("base64") : undefined,
  }));
  await rename(requestPath + ".tmp", requestPath);
  const replyPath = join(replyDir, `reply-${index}.json`);
  while (!(await Bun.file(replyPath).exists())) await Bun.sleep(5);
  const reply: Reply = await Bun.file(replyPath).json();
  if ("error" in reply) throw new Error(reply.error);
  return new Response(Buffer.from(reply.body, "base64"), { status: reply.status });
}, { preconnect: fetch.preconnect });

const resultPath = join(replyDir, "result.json");
try {
  const config = configFrom(await Bun.file(Bun.argv[2]).json());
  await Bun.write(resultPath, JSON.stringify({ pid: process.pid, ...await workerAction(config, "publish", fetcher) }));
} catch (error) {
  await Bun.write(resultPath, JSON.stringify({ error: String(error) }));
  process.exitCode = 1;
}
