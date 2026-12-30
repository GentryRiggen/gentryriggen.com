import http, { type IncomingMessage, type RequestListener } from "node:http";
import { MAX_CLIP_BYTES, type ApiError } from "@/lib/quiz/api";
import { headersFor } from "./app";
import { BODY_MS } from "./budget";
import type { Log } from "./log";

// Google's web framework reads every body before our code is asked anything. It
// unzips up to a gigabyte, for anybody, and it logs a line of JSON it can't
// read. So this stands in front of it: it reads the body itself, and the
// framework, finding nothing left to read, passes the request on as it is.

/** After a refusal, how long the rest of a body is still thrown away. */
const LINGER_MS = 1000;
const FIRST_ROOM = 64 * 1024;

const bodies = new WeakMap<IncomingMessage, Buffer>();

/** The body, exactly as sent. A request that didn't come by the gate throws. */
export function bodyOf(request: IncomingMessage): Buffer {
  const body = bodies.get(request);
  if (!body) throw new Error("That request didn't come by the gate");
  return body;
}

export function gated(
  {
    isLocal,
    log,
    bodyMs = BODY_MS,
  }: { isLocal: boolean; log: Log; bodyMs?: number },
  next: RequestListener
): RequestListener {
  return (request, response) => {
    let isRefused = false;
    const refuse = (status: number, error: ApiError["error"]) => {
      isRefused = true;
      log("INFO", { event: "request", route: "gate", status, code: error });
      response.writeHead(status, {
        ...headersFor(isLocal, request.headers.origin),
        "Content-Type": "application/json; charset=utf-8",
        Connection: "close",
      });
      response.end(JSON.stringify({ error } satisfies ApiError));
      // Closing at once could cost them the answer.
      request.resume();
      setTimeout(() => request.destroy(), LINGER_MS).unref();
    };

    const { headers, url = "/" } = request;
    if (headers["content-encoding"] !== undefined) {
      return refuse(400, "bad_request");
    }
    if (Number(headers["content-length"] ?? 0) > MAX_CLIP_BYTES) {
      return refuse(400, "too_big");
    }
    try {
      decodeURIComponent(url.split("?")[0]);
    } catch {
      // The framework would answer this with a page of its own.
      return refuse(404, "not_found");
    }

    // One block that grows. A list of pieces could weigh far more than what is
    // in them, if somebody sent it a byte at a time.
    let room = Buffer.alloc(0);
    let size = 0;
    // A few bytes now and then would keep a place taken for ever.
    const late = setTimeout(() => {
      room = Buffer.alloc(0);
      refuse(408, "busy");
    }, bodyMs);
    late.unref();
    request.on("close", () => clearTimeout(late));
    request.on("data", (piece: Buffer) => {
      if (isRefused) return;
      const total = size + piece.length;
      if (total > MAX_CLIP_BYTES) {
        clearTimeout(late);
        room = Buffer.alloc(0);
        return refuse(400, "too_big");
      }
      if (total > room.length) {
        const bigger = Math.max(total, room.length * 2, FIRST_ROOM);
        const grown = Buffer.alloc(Math.min(bigger, MAX_CLIP_BYTES));
        room.copy(grown, 0, 0, size);
        room = grown;
      }
      piece.copy(room, size);
      size = total;
    });
    request.on("end", () => {
      clearTimeout(late);
      if (isRefused) return;
      bodies.set(request, room.subarray(0, size));
      next(request, response);
    });
    // They hung up: there is nobody to answer.
    request.on("error", () => undefined);
  };
}

/**
 * Puts the gate in front of the next web server that is made. The framework
 * reads our file first and makes its server after. Should that ever change,
 * `bodyOf` refuses everything, so nobody can come in another way.
 */
export function installGate(options: { isLocal: boolean; log: Log }) {
  const { createServer } = http;
  const once = (app: RequestListener) => {
    Object.assign(http, { createServer });
    return createServer(gated(options, app));
  };
  Object.assign(http, { createServer: once });
}
