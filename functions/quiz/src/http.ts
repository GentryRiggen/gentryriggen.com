import type { z } from "zod";
import type { ApiError, ApiErrorCode } from "@/lib/quiz/api";

/**
 * An id that is safe in a path: Firestore's own, ours, and an iPad's hash.
 * Never a dot or a slash, nor __like_this__, which Firestore keeps for itself.
 */
export const PLAIN_ID = /^(?!__.*__$)[A-Za-z0-9_-]{1,128}$/;

/** The parts of a request the routes use. Tests make these by hand. */
export interface ApiRequest {
  method: string;
  path: string;
  query: Record<string, unknown>;
  origin?: string;
  authorization?: string;
  contentType?: string;
  body: Buffer;
}

export interface ApiResponse {
  status: number;
  body?: object | Buffer;
}

const MAX_JSON_BYTES = 16_000;

/** Becomes the answer to the request. It carries a code and nothing else. */
export class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    readonly extra: Omit<ApiError, "error"> = {}
  ) {
    super(code);
  }
}

export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new Refusal(400, "bad_request");
  return parsed.data;
}

export function jsonBody<T>(
  request: ApiRequest,
  schema: z.ZodType<T>,
  most = MAX_JSON_BYTES
): T {
  if (request.body.length > most) throw new Refusal(400, "too_big");
  let value: unknown;
  try {
    value = JSON.parse(request.body.toString("utf8"));
  } catch {
    throw new Refusal(400, "bad_request");
  }
  return parse(schema, value);
}
