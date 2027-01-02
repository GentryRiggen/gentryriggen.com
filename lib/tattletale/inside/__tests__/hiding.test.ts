import { hid, hidingIn, parseHidings } from "../hiding";

describe("how finely they look", () => {
  it("starts gently, and goes up and down by one, never past the ends", () => {
    let all = parseHidings(null);
    expect(hidingIn(all, "armoury")).toBe(0);
    all = hid(all, "armoury", true);
    expect(hidingIn(all, "armoury")).toBe(0);
    for (let i = 0; i < 6; i += 1) all = hid(all, "armoury", false);
    expect(hidingIn(all, "armoury")).toBe(3);
    expect(hidingIn(hid(all, "armoury", true), "armoury")).toBe(2);
    expect(hidingIn(all, "gran")).toBe(0);
  });

  it("reads back what it wrote, and nothing that is spoilt", () => {
    const all = hid({}, "armoury", false);
    expect(parseHidings(JSON.stringify(all))).toEqual(all);
    expect(parseHidings("{")).toEqual({});
    expect(parseHidings('{"armoury":99,"gran":"x"}')).toEqual({ armoury: 3 });
  });
});
