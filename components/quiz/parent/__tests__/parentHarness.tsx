import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ADMIN_UID } from "@/lib/analytics/admin";
import * as client from "@/lib/firebase/client";
import type { ParentRound } from "@/lib/quiz/api";
import { round } from "@/lib/quiz/client/__tests__/parentFixtures";
import { allAt } from "../KidForm";
import ParentApp from "../ParentApp";
import { moved } from "../stray";

// The whole page with a made-up function and sign-in behind it. A test file
// using it mocks lib/firebase/client, lib/firebase/config and next/font/local.

export const firebase = jest.mocked(client);
export const HOUR = 3_600_000;

/** What the made-up function has, and what it was asked. */
export const world = {} as {
  emit: (user: client.AuthUser | null) => void;
  signedInAt: number;
  stored: ParentRound;
  kids: object[];
  questions: object[];
  /** Says no instead, by "METHOD /path". */
  refuse: Record<string, { status: number; body: object }>;
  sent: { call: string; body: unknown }[];
  /** Answers what nothing below does. */
  more: (path: string, body: unknown) => object | undefined;
};

const robin = {
  id: "robin",
  name: "Robin",
  color: "teal",
  levels: allAt(1),
  createdAt: 1,
  isDeleting: false,
};

function reply(call: string, body: unknown): object {
  switch (call) {
    case "GET /parent/kids":
      return { kids: world.kids };
    case "GET /parent/rounds?status=waiting":
      return {
        rounds: world.stored.status === "waiting" ? [world.stored] : [],
      };
    case "GET /parent/rounds?status=open":
    case "GET /parent/rounds?status=redo":
    case "GET /parent/rounds?status=approved":
      return {
        rounds: call.endsWith(world.stored.status) ? [world.stored] : [],
      };
    case "GET /parent/rounds?status=needs_look":
      return { rounds: world.stored.concerns > 0 ? [world.stored] : [] };
    case "GET /parent/rounds/r1":
      return { round: world.stored };
    case "POST /parent/rounds/r1/seen": {
      const { seenFlags } = body as { seenFlags: string[] };
      world.stored = {
        ...world.stored,
        concerns: Math.max(0, world.stored.concerns - seenFlags.length),
        seenFlags: [...world.stored.seenFlags, ...seenFlags],
      };
      return { round: world.stored };
    }
    case "POST /parent/rounds/r1/review": {
      const { then } = body as { then: object };
      world.stored = {
        ...world.stored,
        status: "approve" in then ? "approved" : "redo",
      };
      return { round: world.stored };
    }
    case "GET /parent/questions":
      return { questions: world.questions };
    case "GET /parent/devices":
      return { devices: [{ id: "d1", pairedAt: 1_798_000_000_000 }] };
    case "POST /parent/pair-code":
      return { code: "246810", expiresAt: Date.now() + 600_000 };
    default:
      return world.more(call, body) ?? {};
  }
}

export function setUp() {
  jest.clearAllMocks();
  window.localStorage.clear();
  window.location.hash = "";
  // The test before may have left it far ahead, by its own clock.
  moved();
  world.signedInAt = Date.now() - HOUR;
  world.stored = round();
  world.kids = [robin];
  world.questions = [];
  world.refuse = {};
  world.sent = [];
  world.more = () => undefined;
  firebase.watchAuth.mockImplementation(async (listener) => {
    world.emit = listener;
    return () => {};
  });
  firebase.signOutUser.mockImplementation(async () =>
    act(() => world.emit(null))
  );
  firebase.signInWithEmail.mockImplementation(async () => {
    world.signedInAt = Date.now();
    return { kind: "done" };
  });
  firebase.getSignedIn.mockImplementation(async () => ({
    token: "token",
    signedInAt: world.signedInAt,
  }));
  globalThis.fetch = jest.fn(async (url: string, init: RequestInit) => {
    // Where the test runs is no part of what was approved.
    const path = url
      .replace(/^.*?:\d+/, "")
      .replace(/(\/review)\?zone=.*$/, "$1");
    const call = `${init.method} ${path}`;
    const body = init.body ? JSON.parse(init.body as string) : undefined;
    world.sent.push({ call, body });
    const no = world.refuse[call];
    // As a function too old to know the boat.
    if (!no && call.includes("/boat?") && !world.more(call, body)) {
      const error = { error: "not_found" };
      return { ok: false, status: 404, json: async () => error };
    }
    if (no) return { ok: false, status: no.status, json: async () => no.body };
    const yes = reply(call, body);
    return { ok: true, status: 200, json: async () => yes };
  }) as never;
}

export const button = (name: string | RegExp) =>
  screen.getByRole("button", { name });
/** Longer than a double tap. */
export const later = () => {
  const at = Date.now() + 1_000;
  jest.spyOn(Date, "now").mockReturnValue(at);
};
/** A tap by somebody who has seen what is there. */
export const tap = (element: Element) => {
  later();
  return userEvent.click(element);
};
export const press = (name: string | RegExp) => tap(button(name));
export const calls = (call: string) =>
  world.sent.filter((one) => one.call === call);
export const REVIEW = "POST /parent/rounds/r1/review";

export async function open() {
  const view = render(<ParentApp />);
  await waitFor(() => expect(firebase.watchAuth).toHaveBeenCalled());
  act(() => world.emit({ uid: ADMIN_UID, email: "grown.up@example.test" }));
  await screen.findByRole("navigation", { name: "Pages" });
  return view;
}
/** Robin's round in a list. A worry begins with "Robin," instead. */
export const ROW = /^Robin(?!,)/;
export async function openRound() {
  await open();
  await userEvent.click(await screen.findByRole("button", { name: ROW }));
  await screen.findByRole("heading", { name: "Robin’s round" });
}
/** From the round to one of its questions, by the words it was asked in. */
export async function openQuestion(name: RegExp = /Why did the dog bark/) {
  await press(name);
  return screen.findByRole("article");
}
