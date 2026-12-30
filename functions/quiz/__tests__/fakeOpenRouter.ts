import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";

// A pretend OpenRouter on this computer, for tests. It costs nothing.

export interface Asked {
  headers: IncomingHttpHeaders;
  // Tests look inside freely.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
}
/** null: it never answers. */
export type Answer = { status?: number; body: unknown } | null;

/** A good reply, as OpenRouter gives it. */
export const replying = (value: unknown, change: object = {}) => ({
  body: {
    id: "gen-1",
    provider: "Anthropic",
    model: "anthropic/claude-opus-5.6-20261221",
    choices: [
      {
        finish_reason: "stop",
        message: { role: "assistant", content: JSON.stringify(value) },
      },
    ],
    usage: { prompt_tokens: 900, completion_tokens: 100, cost: 0.0056 },
    ...change,
  },
});

export async function fakeOpenRouter() {
  const asked: Asked[] = [];
  const queue: Answer[] = [];
  let always: (asked: Asked) => Answer = () => ({ status: 500, body: {} });
  const server = createServer((request, response) => {
    let text = "";
    request.on("data", (chunk) => (text += chunk));
    request.on("end", () => {
      const one = { headers: request.headers, body: JSON.parse(text) };
      asked.push(one);
      const answer = queue.length > 0 ? queue.shift()! : always(one);
      if (answer === null) return;
      response.statusCode = answer.status ?? 200;
      response.end(
        typeof answer.body === "string"
          ? answer.body
          : JSON.stringify(answer.body)
      );
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}/`,
    asked,
    /** These answers, one each, then whatever `always` says. */
    next: (...answers: Answer[]) => queue.push(...answers),
    always: (answer: (asked: Asked) => Answer) => (always = answer),
    reset() {
      asked.length = 0;
      queue.length = 0;
    },
    close: () =>
      new Promise<void>((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
}
