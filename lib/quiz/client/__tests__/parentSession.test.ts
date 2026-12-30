import { createParentSession, SIGN_IN_LASTS_MS } from "../parentSession";

const START = 1_800_000_000_000;
let now: number;
let signedIn: { token: string; signedInAt: number } | null;
const read = jest.fn(async () => signedIn);
const make = () => createParentSession(read, () => now);

beforeEach(() => {
  now = START;
  signedIn = { token: "first", signedInAt: START };
});

it("gives the token while the password is fresh", async () => {
  now += SIGN_IN_LASTS_MS - 1;
  const session = make();
  await expect(session.token()).resolves.toBe("first");
  expect(session.isAsking()).toBe(false);
});

it("asks before the function would refuse, and everything waits", async () => {
  const session = make();
  const heard = jest.fn();
  session.subscribe(heard);
  now += SIGN_IN_LASTS_MS;
  const first = session.token();
  await Promise.resolve();
  await Promise.resolve();
  expect(session.isAsking()).toBe(true);
  const second = session.token();
  signedIn = { token: "second", signedInAt: now };
  session.passed();
  await expect(Promise.all([first, second])).resolves.toEqual([
    "second",
    "second",
  ]);
  expect(session.isAsking()).toBe(false);
  expect(heard).toHaveBeenCalledTimes(2);
});

it("asks by itself when it is time to", async () => {
  const session = make();
  await session.check();
  expect(session.isAsking()).toBe(false);
  now += SIGN_IN_LASTS_MS;
  await session.check();
  expect(session.isAsking()).toBe(true);
});

it("believes a password just typed on a phone whose clock is days ahead", async () => {
  now += 5 * SIGN_IN_LASTS_MS;
  const session = make();
  session.passed();
  await expect(session.token()).resolves.toBe("first");
});

it("lets go of what is waiting when they sign out", async () => {
  const session = make();
  const asked = session.askAgain();
  session.close();
  await expect(asked).resolves.toBe(false);
  signedIn = null;
  await expect(session.token()).resolves.toBeNull();
});
