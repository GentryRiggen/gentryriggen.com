import {
  bowDownText,
  helpFor,
  leanText,
  powerText,
  waterText,
  type HelpTopic,
} from "../help";
import { concordia } from "../ships/concordia";
import { empress } from "../ships/empress";
import { specFor } from "../ships";
import { lusitania } from "../ships/lusitania";
import { olympic } from "../ships/olympic";
import { poseidon } from "../ships/poseidon";
import { titanic } from "../ships/titanic";
import { SHIP_WALKS } from "../walk/registry";
import { TITANIC_WALK } from "../walk/titanicDecks";

describe("stat chips", () => {
  it("words each value", () => {
    expect(waterText({ waterAboardT: 12_437 })).toBe("12,400 t of water");
    expect(bowDownText({ trimDeg: 4.24 })).toBe("4.2°");
    expect(bowDownText({ trimDeg: -1 })).toBe("0.0°");
    // After the break: the bow half's pitch, not the stern's trim.
    const pose = { x: 0, y: 0, z: 0, roll: 0, yaw: 0 };
    expect(
      bowDownText({
        trimDeg: 4.3,
        bodies: [
          { ...pose, part: "bow", pitch: (10.8 * Math.PI) / 180 },
          { ...pose, part: "stern", pitch: (4.3 * Math.PI) / 180 },
        ],
      })
    ).toBe("10.8°");
    expect(leanText({ listDeg: -1.1 })).toBe("1.1° to port");
    expect(leanText({ listDeg: 2 })).toBe("2.0° to starboard");
    expect(powerText({ power: 1 })).toBe("Lights on");
    expect(powerText({ power: 0.4 })).toBe("Lights flickering");
    expect(powerText({ power: 0 })).toBe("Lights out");
  });

  it("explains bow down with the break angle", () => {
    const h = helpFor("bow", null);
    expect(h.title).toBe("Bow down");
    expect(h.lines.join(" ")).toMatch(/about 15°/);
  });
});

describe("the Lusitania's help", () => {
  it("words her cards for a torpedo, a list and a shallow sea", () => {
    const controls = helpFor("controls", null, lusitania).lines.join(" ");
    expect(controls).toMatch(/how fast the afternoon goes/);
    expect(controls).toMatch(
      /the Bridge, the Dining Saloon, Boiler Room 1, the Coal Bunker and the Turbine Room/
    );
    expect(helpFor("water", null, lusitania).lines.join(" ")).toMatch(
      /Lusitania weighed about 36,000 t/
    );
    expect(helpFor("lean", null, lusitania).lines.join(" ")).toMatch(
      /coal bunkers/
    );
    expect(helpFor("bow", null, lusitania).lines.join(" ")).toMatch(/93 m/);
    // The Titanic's cards are 1.0's.
    expect(helpFor("controls", null)).toEqual(
      helpFor("controls", null, titanic)
    );
    expect(helpFor("controls", null).lines.join(" ")).toMatch(
      /the Bridge, the Grand Staircase, Boiler Room 6 and the Engine Room/
    );
  });
});

const DECK_ONLY = "deckOnly" as typeof titanic.id;
const deckOnly = { ...titanic, id: DECK_ONLY };

describe("the walk line", () => {
  // A walkable ship with no rooms: a deck-only stand-in.
  beforeAll(() => {
    SHIP_WALKS[DECK_ONLY] = { deck: { ...TITANIC_WALK, ship: DECK_ONLY } };
  });
  afterAll(() => {
    delete SHIP_WALKS[DECK_ONLY];
  });

  it("tells parents about the walking button on both ships", () => {
    for (const ship of [titanic, lusitania])
      expect(helpFor("controls", null, ship).lines.join(" ")).toMatch(
        /walking button puts you on her deck/
      );
  });

  it("mentions doors in plain words, on a ship with rooms only", () => {
    expect(helpFor("controls", null, titanic).lines.join(" ")).toMatch(
      /door button/
    );
    expect(helpFor("controls", null, deckOnly).lines.join(" ")).not.toMatch(
      /door button/
    );
  });

  it("says the door button takes you back out on deck", () => {
    expect(helpFor("controls", null, titanic).lines.join(" ")).toMatch(
      /inside, the door button takes you back out on deck/
    );
  });

  it("tells of her lean and the lifeboats on the Concordia only", () => {
    expect(helpFor("controls", null, concordia).lines.join(" ")).toMatch(
      /slide downhill.*lifeboat/
    );
    expect(helpFor("controls", null, concordia).lines.join(" ")).toMatch(
      /go inside some of her rooms.*glass lift/
    );
    expect(helpFor("controls", null, titanic).lines.join(" ")).not.toMatch(
      /slide downhill/
    );
  });

  it("is left out for a ship you cannot walk on", () => {
    const noWalk = { ...titanic, id: "nope" as typeof titanic.id };
    expect(helpFor("controls", null, noWalk).lines.join(" ")).not.toMatch(
      /walking button/
    );
  });
});

describe("the wave ship's lean card", () => {
  const lean = (v?: "real" | "smaller" | "ahead") =>
    helpFor("lean", null, poseidon, v).lines.join(" ");

  it("matches the wave the run has", () => {
    expect(lean()).toMatch(/rolled her all the way over/);
    expect(lean("real")).toMatch(/rolled her all the way over/);
    expect(lean("smaller")).toMatch(/smaller wave/);
    expect(lean("smaller")).not.toMatch(/rolled her all the way over/);
    expect(lean("ahead")).toMatch(/bow/);
    expect(lean("ahead")).not.toMatch(/port side/);
    expect(lean("ahead")).not.toMatch(/rolled her/);
  });
});

describe("the Olympic's help (spec R21)", () => {
  it("words her cards for the Hawke crash, for her and any ship in it", () => {
    const words = (ship: typeof olympic) =>
      (["controls", "water", "bow", "lean", "power"] as HelpTopic[])
        .flatMap((t) => [
          helpFor(t, null, ship).title,
          ...helpFor(t, null, ship).lines,
        ])
        .join(" ");
    const all = words(olympic);
    expect(all).toContain("HMS Hawke");
    expect(all).toContain("Olympic weighed about 49,000 t");
    expect(all).toContain("how fast the afternoon goes");
    expect(all).toContain(
      "the Bridge, the Grand Staircase, Boiler Room 6 and the Engine Room"
    );
    expect(all).toContain(
      "Real is the afternoon it really happened, and Fun is other times to try."
    );
    expect(all).not.toMatch(/anchor is|while she sinks|stayed at zero/);
    expect(helpFor("bow", null, olympic).lines.join(" ")).toContain(
      "her front stayed about level"
    );
    expect(all).not.toMatch(/iceberg|sank|broke apart/);
    expect(all).not.toMatch(/attack|fight|shot|gun|kill/i);
    // The Titanic's cards are unchanged.
    expect(helpFor("controls", null, titanic).lines.join(" ")).toMatch(
      /The anchor is the time she really sank/
    );
  });
});

describe("the Storstad crash's help (1.38)", () => {
  const UNKIND =
    /\b(die[ds]?|dead|deaths?|kill\w*|drown\w*|people|passengers?|crew|lives|lost|hurt|attack\w*)\b/i;
  const TOPICS: HelpTopic[] = ["controls", "water", "bow", "lean", "power"];

  it("words every card for the Empress and the Storstad kindly", () => {
    for (const ship of [empress, specFor("storstad", "empress")])
      for (const topic of TOPICS) {
        const h = helpFor(topic, null, ship);
        expect(h.lines.length).toBeGreaterThan(0);
        expect(h.lines.join(" ")).not.toMatch(UNKIND);
        expect(h.lines.join(" ")).not.toMatch(/HMS Hawke|iceberg/);
      }
  });

  it("names the ship that hit her", () => {
    const all = (ship: typeof empress) =>
      TOPICS.map((t) => helpFor(t, null, ship).lines.join(" ")).join(" ");
    expect(all(empress)).toMatch(/Storstad/);
    expect(all(specFor("storstad", "empress"))).toMatch(/Empress of Ireland/);
  });
});
