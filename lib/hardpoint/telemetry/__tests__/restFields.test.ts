import { fromRestFields, toRestFields } from "../restFields";
import { parseRecord } from "../record";
import { playedRecord } from "./fixtures";
import { buildBattleCommitBody } from "../send";

describe("Firestore REST fields", () => {
  it("read a record the game sent back to one parseRecord accepts", () => {
    const record = playedRecord();
    const body = buildBattleCommitBody("p", "x".repeat(20), record) as {
      writes: { update: { fields: unknown } }[];
    };
    const fields = body.writes[0].update.fields;
    expect(parseRecord(fromRestFields(fields))).toEqual(record);
  });

  it("turn unknown or unsafe values into nothing", () => {
    expect(
      fromRestFields({
        a: { integerValue: "99999999999999999999" },
        b: { bytesValue: "AAAA" },
        c: { mapValue: { fields: { s: { stringValue: "x" } } } },
        d: null,
      })
    ).toEqual({ a: undefined, b: undefined, c: { s: "x" }, d: undefined });
    const proto = fromRestFields(
      JSON.parse('{"__proto__": {"stringValue": "x"}}')
    );
    expect(Object.getPrototypeOf(proto)).toBe(Object.prototype);
    expect(Object.prototype.hasOwnProperty.call(proto, "__proto__")).toBe(true);
  });

  it("write flat fields", () => {
    expect(toRestFields({ s: "a", n: 3, b: true })).toEqual({
      s: { stringValue: "a" },
      n: { integerValue: "3" },
      b: { booleanValue: true },
    });
    expect(() => toRestFields({ n: 1.5 })).toThrow();
  });
});
