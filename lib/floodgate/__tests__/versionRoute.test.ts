import { GET, dynamic } from "@/app/floodgate/version.json/route";
import { FLOODGATE_VERSION } from "../version";

// jsdom has no Response; a stand-in with Response.json's shape is enough.
class FakeResponse {
  constructor(private body: unknown) {}
  static json(body: unknown) {
    return new FakeResponse(body);
  }
  json() {
    return Promise.resolve(this.body);
  }
}

describe("/floodgate/version.json", () => {
  const original = globalThis.Response;
  beforeAll(() => {
    (globalThis as unknown as { Response: unknown }).Response = FakeResponse;
  });
  afterAll(() => {
    globalThis.Response = original;
  });

  it("is static and serves the release version", async () => {
    expect(dynamic).toBe("force-static");
    const body = await GET().json();
    expect(body.version).toBe(FLOODGATE_VERSION);
  });
});
