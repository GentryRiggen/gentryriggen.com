import type { ApiError } from "@/lib/quiz/api";
import { ipad, parent } from "./auth";
import type { App } from "./db";
import { PLAIN_ID, Refusal, type ApiRequest, type ApiResponse } from "./http";
import { codeOf } from "./log";
import { ROUTES, type Route } from "./routes";

const SITE = "https://gentryriggen.com";
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export interface Answer extends ApiResponse {
  headers: Record<string, string>;
}

const isAllowed = (isLocal: boolean, origin: string) =>
  origin === SITE || (isLocal && LOCAL.test(origin));

/** What every answer carries, whatever it is. */
export function headersFor(isLocal: boolean, origin: string | undefined) {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    Vary: "Origin",
  };
  if (origin !== undefined && isAllowed(isLocal, origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function find(
  method: string,
  path: string
): { route: Route; ids: string[] } | null {
  // An address that still has the function's name in front means the same.
  const parts = path.replace(/^\/quiz(?=\/)/, "").split("/");
  for (const route of ROUTES) {
    const pattern = route.path.split("/");
    if (route.method !== method || pattern.length !== parts.length) continue;
    const isMatch = pattern.every((part, i) =>
      part === ":id" ? PLAIN_ID.test(parts[i]) : part === parts[i]
    );
    if (isMatch) {
      return { route, ids: parts.filter((_, i) => pattern[i] === ":id") };
    }
  }
  return null;
}

async function run(app: App, request: ApiRequest, route: Route, ids: string[]) {
  const call = { app, request, ids };
  if (route.who === "anyone") return route.run(call);
  const home = await (route.who === "ipad" ? ipad : parent)(app, request);
  return route.run({ ...call, home });
}

/** The whole function, without the web server around it. */
export async function handle(app: App, request: ApiRequest): Promise<Answer> {
  const started = Date.now();
  const { origin, method } = request;
  const headers = headersFor(app.isLocal, origin);
  if (origin !== undefined && !isAllowed(app.isLocal, origin)) {
    const body: ApiError = { error: "not_allowed" };
    return { status: 403, headers, body };
  }
  if (method === "OPTIONS") {
    headers["Access-Control-Allow-Methods"] = "GET, POST, PATCH, DELETE";
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    headers["Access-Control-Max-Age"] = "3600";
    return { status: 204, headers };
  }

  const found = find(method, request.path);
  const route = found ? `${method} ${found.route.path}` : "none";
  const done = (status: number, code?: string) =>
    app.log(status < 500 ? "INFO" : "ERROR", {
      event: "request",
      route,
      status,
      ms: Date.now() - started,
      ...(code && { code }),
    });
  try {
    if (!found) throw new Refusal(404, "not_found");
    const body = await run(app, request, found.route, found.ids);
    if (Buffer.isBuffer(body)) headers["Content-Type"] = "audio/wav";
    done(200);
    return { status: 200, headers, body: body ?? {} };
  } catch (error) {
    if (error instanceof Refusal) {
      done(error.status, error.code);
      const body: ApiError = { error: error.code, ...error.extra };
      return { status: error.status, headers, body };
    }
    done(500, codeOf(error));
    const body: ApiError = { error: "broken" };
    return { status: 500, headers, body };
  }
}
