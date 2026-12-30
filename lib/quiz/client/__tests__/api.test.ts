import { apiBase, createQuizApi, newClientId } from "../api";

const live = { isProduction: true, isE2e: false };

describe("where the function is", () => {
  it("is the live one only for the site as it ships", () => {
    expect(apiBase("gentryriggen.com", live)).toBe(
      "https://us-central1-gentryriggen.cloudfunctions.net/quiz"
    );
    for (const [host, env] of [
      ["localhost", live],
      ["127.0.0.1", live],
      ["gentryriggen.com", { ...live, isE2e: true }],
      ["gentryriggen.com", { ...live, isProduction: false }],
    ] as const) {
      expect(apiBase(host, env)).toBe("http://127.0.0.1:8787");
    }
    expect(apiBase("x", { ...live, override: "http://here" })).toBe(
      "http://here"
    );
  });
});

describe("a call", () => {
  const fetched = jest.fn();
  const api = createQuizApi("http://quiz", () => "key");
  const answers = (status: number, body: unknown) =>
    fetched.mockResolvedValueOnce({
      ok: status < 400,
      status,
      json: async () => body,
    });
  beforeEach(() => {
    fetched.mockReset();
    globalThis.fetch = fetched;
  });
  const answer = {
    clientId: "a".repeat(32),
    turn: 3,
    wording: 1,
    thinkMs: null,
    given: { dontKnow: true },
  } as const;

  it("sends the key, and leaves an unknown thinking time out", async () => {
    answers(200, { round: null });
    await api.answer("r1", answer);
    const [url, request] = fetched.mock.calls[0];
    expect(url).toBe(
      `http://quiz/rounds/r1/answers?turn=3&clientId=${answer.clientId}&wording=1`
    );
    expect(request.headers).toEqual({
      Authorization: "Bearer key",
      "Content-Type": "application/json",
    });
    expect(request.credentials).toBe("omit");
  });

  it("sends a recording as it is", async () => {
    answers(200, {});
    const wav = new Blob(["RIFF"], { type: "audio/wav" });
    await api.answer("r1", { ...answer, thinkMs: 1200, given: { wav } });
    const [url, request] = fetched.mock.calls[0];
    expect(url).toContain("thinkMs=1200");
    expect(request.body).toBe(wav);
    expect(request.headers["Content-Type"]).toBe("audio/wav");
  });

  it("says how much of a recording has gone", async () => {
    const gone: number[] = [];
    const headers: Record<string, string> = {};
    const real = globalThis.XMLHttpRequest;
    class Sending {
      status = 200;
      responseText = '{"round":{"id":"r1"}}';
      upload: Record<string, (event?: object) => void> = {};
      onload = () => {};
      open = jest.fn();
      setRequestHeader = (name: string, value: string) => {
        headers[name] = value;
      };
      send = () => {
        this.upload.onprogress({ loaded: 1, total: 4 });
        this.upload.onload();
        this.onload();
      };
    }
    globalThis.XMLHttpRequest = Sending as never;
    const wav = new Blob(["RIFF"], { type: "audio/wav" });
    const reply = await api.answer(
      "r1",
      { ...answer, given: { wav } },
      (part) => gone.push(part)
    );
    globalThis.XMLHttpRequest = real;
    expect(reply).toEqual({ ok: true, value: { round: { id: "r1" } } });
    expect(gone).toEqual([0.25, 1]);
    expect(headers).toEqual({
      Authorization: "Bearer key",
      "Content-Type": "audio/wav",
    });
    expect(fetched).not.toHaveBeenCalled();
  });

  it("tells a refusal from no internet", async () => {
    const round = { id: "r1" };
    answers(409, { error: "turn_taken", round });
    expect(await api.answer("r1", answer)).toEqual({
      ok: false,
      why: "turn_taken",
      round,
    });
    fetched.mockRejectedValueOnce(new TypeError("Load failed"));
    expect(await api.kids()).toEqual({ ok: false, why: "offline" });
    fetched.mockResolvedValueOnce({
      ok: false,
      status: 502,
      json: async () => {
        throw new Error("not JSON");
      },
    });
    expect(await api.kids()).toEqual({ ok: false, why: "broken" });
  });

  it("lets go of a request when the internet does", async () => {
    fetched.mockImplementationOnce(
      (_url, { signal }: RequestInit) =>
        new Promise((_done, fail) => {
          signal?.addEventListener("abort", () => fail(new Error("aborted")));
        })
    );
    const kids = api.kids();
    window.dispatchEvent(new Event("offline"));
    expect(await kids).toEqual({ ok: false, why: "offline" });
  });
});

it("makes ids the function takes, never the same twice", () => {
  const ids = Array.from({ length: 50 }, newClientId);
  ids.forEach((id) => expect(id).toMatch(/^[A-Za-z0-9_-]{16,64}$/));
  expect(new Set(ids).size).toBe(50);
});
