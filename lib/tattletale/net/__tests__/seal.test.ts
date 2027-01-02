import { webcrypto } from "node:crypto";
import { TextDecoder, TextEncoder } from "node:util";
import { isOurs } from "../link";
import { from64, newKeys, seal, to64, unseal } from "../seal";

// What every browser has, and Jest's pretend one doesn't.
beforeAll(() => {
  Object.defineProperty(globalThis, "crypto", { value: webcrypto });
  Object.assign(globalThis, { TextDecoder, TextEncoder });
});

const WORDS = "v=0\r\na=candidate:1 1 udp 1 192.0.2.7 5000 typ host";
const GAME = "482915";

describe("what is left at the door", () => {
  it("opens for the two it is between, and says nothing to read", async () => {
    const [red, blue] = [await newKeys(), await newKeys()];
    const box = await seal(WORDS, blue, red.shown, GAME, "offer");
    expect(box).toMatch(/^[\w-]{100,}$/);
    expect(Buffer.from(from64(box)).toString("latin1")).not.toContain("192.0");
    expect(await unseal(box, red, blue.shown, GAME, "offer")).toBe(WORDS);
  });

  it("stays shut for anybody else, the number and all", async () => {
    const [red, blue, other] = [
      await newKeys(),
      await newKeys(),
      await newKeys(),
    ];
    const box = await seal(WORDS, blue, red.shown, GAME, "offer");
    expect(await unseal(box, other, blue.shown, GAME, "offer")).toBeNull();
    expect(await unseal(box, other, red.shown, GAME, "offer")).toBeNull();
    // Nor in another game, nor sent back the other way.
    expect(await unseal(box, red, blue.shown, "482916", "offer")).toBeNull();
    expect(await unseal(box, red, blue.shown, GAME, "answer")).toBeNull();
    // Nor from somebody it isn't from.
    expect(await unseal(box, red, other.shown, GAME, "offer")).toBeNull();
  });

  it("stays shut once it has been meddled with, or is nonsense", async () => {
    const [red, blue] = [await newKeys(), await newKeys()];
    const box = from64(await seal(WORDS, blue, red.shown, GAME, "offer"));
    box[20] ^= 1;
    expect(await unseal(to64(box), red, blue.shown, GAME, "offer")).toBeNull();
    for (const bad of ["", "!!", "AAAA", "A".repeat(200)])
      expect(await unseal(bad, red, blue.shown, GAME, "offer")).toBeNull();
    // A key that is no point on the curve.
    expect(
      await unseal(to64(box), red, "A".repeat(87), GAME, "offer")
    ).toBeNull();
  });

  it("never makes the same box twice", async () => {
    const [red, blue] = [await newKeys(), await newKeys()];
    const one = await seal(WORDS, blue, red.shown, GAME, "offer");
    expect(await seal(WORDS, blue, red.shown, GAME, "offer")).not.toBe(one);
  });

  it("keeps the secret half where nothing can read it", async () => {
    const { kept } = await newKeys();
    await expect(crypto.subtle.exportKey("pkcs8", kept)).rejects.toThrow();
  });
});

describe("what a wire may be made from", () => {
  const line = "m=application 9 UDP/DTLS/SCTP webrtc-datachannel";
  const sdp = (...lines: string[]) => ["v=0", ...lines].join("\r\n");
  it("is one line for words, and nothing for sound or pictures", () => {
    expect(isOurs(sdp(line), "offer")).toBe(true);
    expect(isOurs(sdp(line, "a=setup:active"), "answer")).toBe(true);
    expect(isOurs(sdp(line), "answer")).toBe(false);
    expect(isOurs(sdp(line, "m=audio 9 RTP 0"), "offer")).toBe(false);
    expect(isOurs(sdp("m=video 9 RTP 0"), "offer")).toBe(false);
    expect(isOurs(line, "offer")).toBe(false);
    expect(isOurs(sdp(line) + " ".repeat(6000), "offer")).toBe(false);
    expect(isOurs("", "offer")).toBe(false);
  });
});
