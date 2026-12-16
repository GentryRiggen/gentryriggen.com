import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { fullNameOf } from "@/lib/shipwreck/ships/names";
import { layoutLineup, type LineupItem } from "../layout";
import {
  amountWords,
  cardWords,
  feetWords,
  isLongestInGame,
  sailingTodayLine,
} from "../words";

const item = (id: string): LineupItem => {
  const p = layoutLineup("lie").find((q) => q.item.id === id);
  if (!p) throw new Error(id);
  return p.item;
};

describe("amountWords", () => {
  it("rounds to the nearest half and says which way", () => {
    expect(amountWords(2.94)).toEqual({ how: "almost", n: "3" });
    expect(amountWords(3.0)).toEqual({ how: "as", n: "3" });
    expect(amountWords(3.03)).toEqual({ how: "as", n: "3" });
    expect(amountWords(2.62)).toEqual({ how: "more", n: "2 and a half" });
    expect(amountWords(2.48)).toEqual({ how: "as", n: "2 and a half" });
  });

  it("never says 0 for something small", () => {
    expect(amountWords(0.1).n).toBe("half");
  });

  it("counts whole ones from ten up", () => {
    expect(amountWords(22.26)).toEqual({ how: "more", n: "22" });
    expect(amountWords(8.97)).toEqual({ how: "as", n: "9" });
    expect(amountWords(14.6)).toEqual({ how: "almost", n: "15" });
  });
});

describe("feetWords", () => {
  it("puts commas in big numbers", () => {
    expect(feetWords(1454 * 0.3048)).toBe("1,454 feet");
    expect(feetWords(12)).toBe("39 feet");
  });
});

describe("cardWords for a ship", () => {
  it("gives the Titanic's length and two comparisons, lying", () => {
    const w = cardWords(item("titanic"), "lie");
    expect(w.title).toBe("Titanic");
    expect(w.madeUp).toBe(false);
    expect(w.lines).toEqual([
      "269 metres (883 feet) long.",
      "Almost as long as 3 football fields.",
      "A bit longer than 22 school buses in a row.",
    ]);
  });

  it("says how tall she stands, and the skyscraper's roof", () => {
    const w = cardWords(item("titanic"), "stand");
    expect(w.lines[0]).toBe("Stood on her stern: 269 metres (883 feet) tall.");
    expect(w.lines.join(" ")).toContain(
      "The Empire State Building is 381 metres (1,250 feet) to its roof."
    );
  });

  it("gives the little Endurance's length, lying", () => {
    const w = cardWords(item("endurance"), "lie");
    expect(w.title).toBe("Endurance");
    expect(w.lines).toEqual([
      "44 metres (144 feet) long.",
      "As long as half a football field.",
      "A bit longer than 3 and a half school buses in a row.",
    ]);
    expect(cardWords(item("endurance"), "stand").lines[1]).toBe(
      "As tall as half a football field stood on end."
    );
  });

  it("never calls the 17 m yacht half a football field", () => {
    expect(cardWords(item("winterhaven"), "lie").lines).toEqual([
      "The littlest boat in the game, bought for one dollar.",
      "17 metres (56 feet) long.",
      "5 of her would fit along a football field. The Titanic is as long as 16 of her.",
      "Almost as long as 1 and a half school buses in a row.",
    ]);
    const stood = cardWords(item("winterhaven"), "stand").lines;
    expect(stood).toContain(
      "Almost as tall as 1 and a half school buses stood on end."
    );
    expect(stood.join(" ")).not.toContain("football");
  });

  it("says the Poseidon is made up", () => {
    const w = cardWords(item("poseidon"), "lie");
    expect(w.madeUp).toBe(true);
    expect(w.lines[0]).toBe(
      "A made-up ship from a film: this is the game's size for her."
    );
  });

  it("calls the Icon of the Seas the biggest, sailing today, not made up", () => {
    const w = cardWords(item("icon"), "lie");
    expect(w.madeUp).toBe(false);
    expect(w.lines[0]).toBe(
      "The biggest ship in the game, and one of the biggest in the world. She is sailing today and has never sunk."
    );
    expect(w.lines.join(" ")).not.toMatch(/made-up/);
    expect(w.lines[1]).toBe("365 metres (1,197 feet) long.");
    const stand = cardWords(item("icon"), "stand");
    expect(stand.lines[0]).toMatch(/^The biggest ship in the game/);
  });

  it("calls her sister the Legend of the Seas the biggest too (a tie)", () => {
    const w = cardWords(item("legend"), "lie");
    expect(w.title).toBe("Legend of the Seas");
    expect(w.lines[0]).toBe(
      "The biggest ship in the game, and one of the biggest in the world. She is sailing today and has never sunk."
    );
    expect(w.lines[1]).toBe("365 metres (1,197 feet) long.");
  });

  it("calls the Wonder of the Seas one of the biggest in the world, not the biggest in the game", () => {
    const w = cardWords(item("wonder"), "lie");
    expect(w.title).toBe("Wonder of the Seas");
    expect(w.madeUp).toBe(false);
    expect(isLongestInGame(getShip("wonder"))).toBe(false);
    expect(w.lines[0]).toBe(
      "One of the biggest ships in the world, almost as long as the Icon of the Seas. She is sailing today and has never sunk."
    );
    expect(w.lines[1]).toBe("362 metres (1,188 feet) long.");
  });

  it("calls only the longest ship(s) the biggest in the game", () => {
    expect(isLongestInGame(getShip("icon"))).toBe(true);
    expect(isLongestInGame(getShip("legend"))).toBe(true);
    expect(isLongestInGame(getShip("titanic"))).toBe(false);
    // A sailing-today ship a little shorter (the Wonder's 362 m).
    expect(sailingTodayLine({ loa: 362.12 })).toBe(
      "One of the biggest ships in the world, almost as long as the Icon of the Seas. She is sailing today and has never sunk."
    );
    expect(sailingTodayLine({ loa: 364.75 })).toMatch(
      /^The biggest ship in the game/
    );
  });

  it("has words for every ship in the registry", () => {
    for (const id of SHIP_IDS) {
      const w = cardWords(item(id), "lie");
      expect(w.title).toBe(fullNameOf(getShip(id)));
      expect(w.lines.join(" ")).toContain(
        `${Math.round(getShip(id).loa)} metres`
      );
    }
  });
});

describe("cardWords for a landmark", () => {
  it("gives the skyscraper's two heights", () => {
    const w = cardWords(item("esb"), "lie");
    expect(w.lines).toContain(
      "443 metres (1,454 feet) to the tip of its mast."
    );
    expect(w.lines).toContain("381 metres (1,250 feet) to its roof.");
    expect(w.lines).toContain(
      "Even the longest ship here, stood on end, would not reach its roof."
    );
  });

  it("measures the field goal line to goal line", () => {
    const w = cardWords(item("field"), "lie");
    expect(w.lines[0]).toBe(
      "100 yards (91 metres) from goal line to goal line."
    );
    expect(w.lines).toContain("110 metres (360 feet) with both end zones.");
    expect(w.lines).toContain("The Titanic is almost as long as 3 of them.");
  });

  it("compares the bus and the whale with the Titanic", () => {
    expect(cardWords(item("bus"), "lie").lines).toEqual([
      "About 12 metres (40 feet) long.",
      "The Titanic is a bit longer than 22 of them in a row.",
    ]);
    expect(cardWords(item("whale"), "lie").lines).toEqual([
      "About 30 metres (98 feet) long: the biggest blue whales grow this long.",
      "As long as 2 and a half school buses.",
      "The Titanic is as long as 9 of them.",
    ]);
  });
});
