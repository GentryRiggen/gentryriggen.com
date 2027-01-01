import { GRANS_HOUSE } from "@/lib/tattletale/house/gran";
import { newMemory } from "@/lib/tattletale/memory";
import { newRound } from "@/lib/tattletale/round";
import type { Place, Round } from "@/lib/tattletale/types";
import { heatOf } from "../music/heat";

/** A hunt, with you a chair in the living room and Gran wherever. */
function hunt(gran: Place, face: 1 | -1 = 1, kid: Place = { f: 0, x: 16 }) {
  const r = newRound(GRANS_HOUSE, 5, 1, newMemory());
  r.phase = "hunt";
  r.kid.at = { ...kid, link: null, t: 0, face: 1 };
  r.kid.as = "chair";
  r.gran.at = { ...gran, link: null, t: 0, face };
  r.gran.doing = { do: "look", left: 1, total: 2 };
  return r;
}
const with_ = (r: Round, then: (r: Round) => void): number => {
  then(r);
  return heatOf(r);
};

describe("heat", () => {
  it("rises all the way as she comes: attic, hall, door, chair", () => {
    const way = [
      hunt({ f: 2, x: 3 }),
      hunt({ f: 1, x: 8 }),
      hunt({ f: 0, x: 9 }),
      hunt({ f: 0, x: 12 }),
      hunt({ f: 0, x: 12.6 }),
      hunt({ f: 0, x: 14.5 }),
      hunt({ f: 0, x: 15.5 }),
    ].map(heatOf);
    expect([...way].sort((a, b) => a - b)).toEqual(way);
    expect(way[0]).toBeLessThan(0.1);
    expect(way[3]).toBeGreaterThan(0.2);
    expect(way[3]).toBeLessThan(0.46);
    expect(way[4]).toBeGreaterThan(0.46);
    expect(way[6]).toBeLessThan(0.9);
  });

  it("is as hot as it gets with her nose against yours", () => {
    const r = hunt({ f: 0, x: 15.4 });
    const near = heatOf(r);
    const you = r.things.length;
    const lean = with_(r, () => {
      r.gran.doing = { do: "lean", left: 1, target: you, clue: null };
    });
    expect(lean).toBeGreaterThan(0.95);
    expect(lean).toBeGreaterThan(near + 0.1);
    const use = with_(r, () => {
      r.gran.doing = { do: "use", left: 1, total: 3, key: you, use: "sit" };
    });
    expect(use).toBeGreaterThan(0.95);
  });

  it("is hotter facing you, and with the giggles", () => {
    expect(heatOf(hunt({ f: 0, x: 14 }, 1))).toBeGreaterThan(
      heatOf(hunt({ f: 0, x: 14 }, -1))
    );
    expect(
      with_(hunt({ f: 0, x: 14 }), (r) => {
        r.kid.giggle = 0.9;
      })
    ).toBeGreaterThan(heatOf(hunt({ f: 0, x: 14 })));
  });

  it("gives nothing away that isn't on the screen", () => {
    const at = { f: 0, x: 12 };
    const plain = heatOf(hunt(at, -1));
    const you = hunt(at).things.length;
    const kid = { f: 0, x: 16 };
    const secrets: ((r: Round) => void)[] = [
      // She is only pretending to leave.
      (r) => {
        r.gran.doing = {
          do: "bluff",
          legs: [],
          left: 1,
          room: "living",
          then: { go: "target", target: you, at: kid, clue: null },
        };
      },
      // She has made up her mind, and nobody knows.
      (r) => {
        r.gran.doing = {
          do: "think",
          left: 1,
          then: { go: "target", target: you, at: kid, clue: null },
        };
      },
      (r) => {
        r.gran.doing = {
          do: "go",
          legs: [],
          intent: { go: "target", target: you, at: kid, clue: null },
        };
      },
      (r) => {
        r.gran.mind.doubt = 99;
        r.gran.mind.memory.been.chair = 5;
        r.gran.mind.known = [];
      },
    ];
    for (const secret of secrets)
      expect(with_(hunt(at, -1), secret)).toBe(plain);
  });

  it("is nothing at all before and after", () => {
    for (const phase of ["count", "over"] as const)
      expect(
        with_(hunt({ f: 0, x: 15.4 }), (r) => {
          r.phase = phase;
        })
      ).toBe(0);
  });

  it("stays between 0 and 1 on the stairs and everywhere else", () => {
    for (const link of GRANS_HOUSE.links)
      for (const t of [0.1, 0.5, 0.9]) {
        const r = hunt({ f: link.a.f, x: link.a.x });
        r.gran.at.link = link.id;
        r.gran.at.t = t;
        const heat = heatOf(r);
        expect(heat).toBeGreaterThanOrEqual(0);
        expect(heat).toBeLessThanOrEqual(1);
      }
  });
});
