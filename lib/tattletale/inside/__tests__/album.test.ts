import { joined, keep, newAlbum, parseAlbum } from "../album";
import type { Mark } from "../types";

const mark = (total: number): Mark => ({
  seen: 1,
  out: 0.2,
  belongs: 1,
  total,
  name: 3,
  why: "none",
});
const JPG = "data:image/jpeg;base64,AAAA";

test("only a better one goes in", () => {
  const a = keep(newAlbum(), "real", "teapot", mark(50), JPG);
  expect(a.isBest).toBe(true);
  expect(keep(a.album, "real", "teapot", mark(50), JPG).isBest).toBe(false);
  expect(
    keep(a.album, "real", "teapot", mark(51), JPG).album.best.teapot?.total
  ).toBe(51);
});

test("what can be read is kept, and nothing throws", () => {
  expect(parseAlbum(null)).toEqual(newAlbum());
  expect(parseAlbum("{nope")).toEqual(newAlbum());
  const a = parseAlbum(
    JSON.stringify({
      best: {
        teapot: { total: 90, picture: JPG },
        vase: { total: 20, picture: "https://elsewhere.example/x.jpg" },
        dragon: { total: 90, picture: JPG },
        clock: "hm",
      },
      known: ["slide", 3],
      rounds: 2.5,
    })
  );
  expect(a.best).toEqual({ teapot: { total: 90, name: 5, picture: JPG } });
  expect(a.known).toEqual(["slide"]);
  expect(a.rounds).toBe(2);
});

test("two tabs make one album", () => {
  const a = keep(newAlbum(), "real", "teapot", mark(50), JPG).album;
  const b = keep(
    keep(newAlbum(), "real", "teapot", mark(70), JPG).album,
    "real",
    "vase",
    mark(10),
    JPG
  ).album;
  const both = joined(a, b);
  expect(both.best.teapot?.total).toBe(70);
  expect(both.best.vase?.total).toBe(10);
});
