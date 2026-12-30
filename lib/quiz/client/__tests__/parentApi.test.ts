import { zoneHere } from "../api";
import { createParentApi } from "../parentApi";

const fetched = jest.fn();
const session = { token: jest.fn(), askAgain: jest.fn() };
const api = createParentApi("http://quiz", session);
const answers = (status: number, body: unknown) =>
  fetched.mockResolvedValueOnce({
    ok: status < 400,
    status,
    json: async () => body,
    arrayBuffer: async () => new ArrayBuffer(4),
  });

beforeEach(() => {
  jest.resetAllMocks();
  globalThis.fetch = fetched;
  session.token.mockResolvedValue("token");
});

it("sends the sign-in, and nothing is to be kept", async () => {
  answers(200, { kids: [] });
  await expect(api.kids()).resolves.toEqual({ ok: true, value: { kids: [] } });
  const [url, request] = fetched.mock.calls[0];
  expect(url).toBe("http://quiz/parent/kids");
  expect(request).toMatchObject({
    headers: { Authorization: "Bearer token" },
    cache: "no-store",
    credentials: "omit",
  });
});

it.each(["sign_in_again", "sign_in"])(
  "sends the same thing again after the password when refused with %s",
  async (error) => {
    answers(401, { error });
    answers(200, { round: { id: "r" } });
    session.askAgain.mockResolvedValue(true);
    const review = {
      turn: 1,
      results: { q: "knew" as const },
      seenFlags: [],
      then: { approve: true as const },
    };
    await expect(api.review("r", review)).resolves.toMatchObject({ ok: true });
    expect(fetched).toHaveBeenCalledTimes(2);
    expect(fetched.mock.calls[1][1].body).toBe(JSON.stringify(review));
  }
);

it("asks for the password once, not for ever", async () => {
  answers(401, { error: "sign_in_again" });
  answers(401, { error: "sign_in_again" });
  session.askAgain.mockResolvedValue(true);
  await expect(api.kids()).resolves.toEqual({
    ok: false,
    why: "sign_in_again",
  });
  expect(session.askAgain).toHaveBeenCalledTimes(1);
});

it("sends nothing once signed out", async () => {
  session.token.mockResolvedValue(null);
  await expect(api.kids()).resolves.toEqual({ ok: false, why: "sign_in" });
  expect(fetched).not.toHaveBeenCalled();
});

it("says what is unsettled", async () => {
  answers(409, { error: "unsettled", questions: ["q"], answers: ["a"] });
  await expect(
    api.review("r", {
      turn: 1,
      results: {},
      seenFlags: [],
      then: { approve: true },
    })
  ).resolves.toEqual({
    ok: false,
    why: "unsettled",
    questions: ["q"],
    answers: ["a"],
  });
});

it("says where the grown-up is beside what they approve, not in it", async () => {
  answers(200, { round: { id: "r" } });
  const review = {
    turn: 1,
    results: {},
    seenFlags: [],
    then: { approve: true as const },
  };
  await api.review("r", review);
  const [url, { body }] = fetched.mock.calls[0];
  // An older function takes no word it doesn't know in the body.
  expect(body).toBe(JSON.stringify(review));
  expect(url).toBe(
    `http://quiz/parent/rounds/r/review?zone=${encodeURIComponent(zoneHere())}`
  );
});

it("knows no answer from a broken one", async () => {
  fetched.mockRejectedValueOnce(new Error("no"));
  await expect(api.devices()).resolves.toEqual({ ok: false, why: "offline" });
  answers(500, null);
  await expect(api.devices()).resolves.toEqual({ ok: false, why: "broken" });
});

it("brings a recording as sound, never as a link", async () => {
  answers(200, null);
  const reply = await api.clip("a/b");
  expect(fetched.mock.calls[0][0]).toBe("http://quiz/parent/audio/a%2Fb");
  expect(reply.ok && reply.value.type).toBe("audio/wav");
});

it("sends a try's recording as sound, with where the try has got to", async () => {
  answers(200, {});
  const state = { id: "t", turn: 2, lessons: 0, items: [] };
  const wav = new Blob(["sound"]);
  await api.tryAnswer(state, {
    clientId: "abc",
    turn: 2,
    wording: 1,
    thinkMs: null,
    given: { wav },
  });
  const [url, request] = fetched.mock.calls[0];
  const { pathname, searchParams } = new URL(url);
  expect(pathname).toBe("/parent/try/answers");
  expect(JSON.parse(searchParams.get("state")!)).toEqual(state);
  expect(searchParams.has("thinkMs")).toBe(false);
  expect(request.headers["Content-Type"]).toBe("audio/wav");
  expect(request.body).toBe(wav);
});
