import type { Kid, KidColor } from "../../api";
import type { Reply } from "../api";
import { createKidInks, inMemory, onThisIPad } from "../kidInks";

const ROBIN: Kid = { id: "robin", name: "Robin", color: "orange" };
const settle = () => new Promise((done) => setTimeout(done, 0));

function setUp(replies: Reply<unknown>[] = [], keep = inMemory()) {
  const color = jest.fn<Promise<Reply<unknown>>, [string, KidColor]>(
    async () => replies.shift() ?? { ok: true, value: null }
  );
  return { color, keep, inks: createKidInks({ color }, keep) };
}

beforeEach(() => localStorage.clear());

it("changes at once, and leaves the rest to the function once it knows", async () => {
  const { inks, color } = setUp();
  expect(inks.isNew("robin")).toBe(true);
  inks.pick("robin", "purple");
  expect(inks.isNew("robin")).toBe(false);
  expect(inks.dress(ROBIN).color).toBe("purple");
  await settle();
  expect(color.mock.calls).toEqual([["robin", "purple"]]);
  // Changed since, on the grown-up's phone or on another iPad.
  expect(inks.dress({ ...ROBIN, color: "red" }).color).toBe("red");
});

it("stays with an older function that has never heard of it", async () => {
  const keep = onThisIPad();
  const none = { ok: false, why: "not_found" } as const;
  const { inks } = setUp([none], keep);
  inks.pick("robin", "midnight");
  await settle();
  // The page is opened again, and by now the function is newer.
  const later = setUp([], onThisIPad());
  expect(later.inks.dress(ROBIN).color).toBe("midnight");
  later.inks.dress(ROBIN);
  await settle();
  expect(later.color.mock.calls).toEqual([["robin", "midnight"]]);
  expect(later.inks.dress(ROBIN).color).toBe("orange");
});

it("keeps the last of several, whichever reply comes first", async () => {
  let answer = () => {};
  const color = jest
    .fn<Promise<Reply<unknown>>, [string, KidColor]>()
    .mockReturnValueOnce(
      new Promise((done) => {
        answer = () => done({ ok: true, value: null });
      })
    )
    .mockResolvedValue({ ok: false, why: "offline" });
  const inks = createKidInks({ color }, inMemory());
  inks.pick("robin", "red");
  inks.pick("robin", "blue");
  await settle();
  answer();
  await settle();
  expect(inks.dress(ROBIN).color).toBe("blue");
});

it("makes do with whatever it finds", () => {
  localStorage.setItem("quiz:inks:v1", "{nonsense");
  const { inks } = setUp([], onThisIPad());
  expect(inks.isNew("robin")).toBe(true);
  expect(inks.dress({ ...ROBIN, color: "beige" as KidColor }).color).toBe(
    "midnight"
  );
});
