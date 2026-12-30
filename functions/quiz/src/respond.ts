import type { IncomingMessage, ServerResponse } from "node:http";
import { handle, type Answer } from "./app";
import type { App } from "./db";
import { bodyOf } from "./gate";

/** One request, once it is past the gate, answered. */
export async function respond(
  app: App,
  request: IncomingMessage,
  response: ServerResponse
): Promise<void> {
  const { headers, method = "GET", url = "/" } = request;
  const [path, ...search] = url.split("?");
  const answer: Answer = await handle(app, {
    method,
    path,
    query: Object.fromEntries(new URLSearchParams(search.join("?"))),
    origin: headers.origin,
    authorization: headers.authorization,
    contentType: headers["content-type"],
    body: bodyOf(request),
  });
  const { status, body } = answer;
  if (body === undefined) {
    response.writeHead(status, answer.headers).end();
  } else if (Buffer.isBuffer(body)) {
    response.writeHead(status, answer.headers).end(body);
  } else {
    const type = { "Content-Type": "application/json; charset=utf-8" };
    response.writeHead(status, { ...answer.headers, ...type });
    response.end(JSON.stringify(body));
  }
}
