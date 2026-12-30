import { readFileSync } from "fs";
import { join } from "path";
import { MAX_FOUND_PER_SHIP } from "../../save";
import { SHIP_IDS, WRECK_IDS, defaultWreckOf, isWreckId } from "../../ships";
import type { ShipId } from "../../ships/types";
import { DIVE_FINDS, findsFor } from "../finds";
import { DIVE_SITES, DIVE_SOURCES, realTripText, siteFor } from "../sites";
import type { DiveFind } from "../types";

const GRIM = /body|bodies|remains|skeleton|bone|shoe|dead|corpse|died/i;

const cardText = (f: DiveFind) => `${f.name} ${f.line} ${f.fact}`;
/** The scan, with the one allowed word ("remember") taken out first. */
const grim = (s: string) => GRIM.test(s.replace(/remember/gi, ""));

describe("dive finds", () => {
  const entries = Object.entries(DIVE_FINDS) as [ShipId, DiveFind[]][];

  it("has ids the save accepts, unique per ship, at most 16 per ship", () => {
    // Well under the save's MAX_FOUND_PER_SHIP (32), so a later build can
    // add finds without the cap dropping any.
    expect(16).toBeLessThan(MAX_FOUND_PER_SHIP);
    for (const [, finds] of entries) {
      expect(finds.length).toBeLessThanOrEqual(16);
      const ids = finds.map((f) => f.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9-]{1,48}$/);
    }
  });

  it("gives every card a name, a line, a fact and an https source", () => {
    for (const [, finds] of entries)
      for (const f of finds) {
        expect(f.name.trim()).not.toBe("");
        expect(f.line.trim()).not.toBe("");
        expect(f.fact.trim()).not.toBe("");
        expect(f.source).toMatch(/^https:\/\/\S+$/);
      }
  });

  it("places every find with finite numbers (debris along 0..1)", () => {
    for (const [, finds] of entries)
      for (const f of finds) {
        const w = f.where;
        const nums =
          w.on === "debris"
            ? [w.along, w.side]
            : w.on === "fallen"
              ? [w.x, w.z, ...(w.standing ? Object.values(w.standing) : [])]
              : w.on === "floor"
                ? [w.x, w.y, w.z ?? 0]
                : [w.x, w.y, w.z];
        for (const n of nums) expect(Number.isFinite(n)).toBe(true);
        if (w.on === "debris") {
          expect(w.along).toBeGreaterThanOrEqual(0);
          expect(w.along).toBeLessThanOrEqual(1);
        }
      }
  });

  it("gives every ship with a wreck at least four finds and a site", () => {
    for (const id of WRECK_IDS) {
      expect(findsFor(id).length).toBeGreaterThanOrEqual(4);
      expect(DIVE_SITES[id]).toBeDefined();
    }
  });

  it("gives a ship with no wreck of her own only her own finds, or none", () => {
    // Seas spec RB6: the giants have finds of their own, keyed by ship, so
    // they show in whatever wreck sank her, never her story's.
    for (const id of SHIP_IDS.filter((k) => !isWreckId(k))) {
      const own = findsFor(id);
      if (own.length === 0) continue;
      const story = findsFor(defaultWreckOf(id));
      for (const f of own) expect(story).not.toContain(f);
    }
    expect(findsFor("storstad")).toEqual([]);
    expect(findsFor("asphalt")).toEqual([]);
    for (const id of ["icon", "legend", "wonder"] as const)
      expect(findsFor(id).length).toBeGreaterThanOrEqual(4);
  });

  it("says on every giant's name card that the real ship is sailing today", () => {
    for (const id of ["icon", "legend", "wonder"] as const) {
      const name = findsFor(id).find((f) => f.id === "name");
      expect(name && cardText(name)).toMatch(/sailing today/);
    }
  });

  it("says on every Poseidon card that she is made up", () => {
    for (const f of findsFor("poseidon"))
      expect(cardText(f)).toMatch(/made-up|story/);
  });

  it("says on every Carnival Triumph card that she never sank or still sails", () => {
    for (const f of findsFor("triumph"))
      expect(cardText(f)).toMatch(/never sank|still sailing/);
  });

  it("says on every Queen Mary card that she never sank", () => {
    for (const f of findsFor("mary")) expect(cardText(f)).toMatch(/never sank/);
    expect(DIVE_SITES.mary?.intro).toMatch(/never sank/);
    expect(DIVE_SITES.mary?.intro).toMatch(/Long Beach/);
  });

  it("says no one has ever seen the Felicity Ace's wreck", () => {
    expect(DIVE_SITES.felicity?.intro).toMatch(/No one has ever seen/);
    for (const f of findsFor("felicity"))
      expect(cardText(f)).not.toMatch(/found|explorers|divers|robot/);
  });

  it("says on every Concordia card that she was taken away in 2014", () => {
    for (const f of findsFor("concordia"))
      expect(cardText(f)).toContain("2014");
  });

  it("never says anything grim", () => {
    for (const [, finds] of entries)
      for (const f of finds)
        // The Arabia's shoes were new, to sell: nobody ever wore them.
        expect(
          grim(
            f.id === "shoe" || f.id === "boots"
              ? cardText(f).replace(/shoes?/gi, "")
              : cardText(f)
          )
        ).toBe(false);
    for (const site of Object.values(DIVE_SITES))
      if (site) expect(grim(`${site.place} ${site.intro}`)).toBe(false);
  });

  it("is empty for a ship without finds", () => {
    expect(findsFor("mary-rose" as ShipId)).toEqual([]);
  });
});

/** The find ids per ship in the spec's "Each wreck" (exactly these). */
const SPEC_FIND_IDS: Partial<Record<ShipId, string[]>> = {
  titanic: [
    "anchors",
    "telemotor",
    "foremast",
    "boilers",
    "china",
    "propellers",
  ],
  lusitania: [
    "propeller",
    "name",
    "anchor-chain",
    "whistle",
    "boilers",
    "porthole",
  ],
  britannic: [
    "bow",
    "crows-nest",
    "funnel",
    "propellers",
    "telemotor",
    "plaque",
  ],
  fitzgerald: [
    "name",
    "bell",
    "pilothouse",
    "taconite",
    "propeller",
    "hatch-cover",
  ],
  carpathia: ["propeller", "rudder", "winch", "porthole"],
  concordia: ["rock", "name", "fan-mussel", "ledge"],
  poseidon: ["name", "propellers", "rudder", "bell"],
  olympic: ["name", "anchors", "telemotor", "propellers", "foremast"],
  // R20 of the Normandie's spec (its anchor added: two of R20's finds lie
  // over the water in her real rest).
  normandie: ["name", "anchor", "propeller", "windows", "forefoot", "funnels"],
  // The Arizona's spec (R10): her wreck as it lies today, a memorial.
  arizona: ["barbette", "mainmast", "black-tears", "bow", "porthole"],
  // The Empress's spec (R17): her wreck as it lies today.
  empress: ["chairs", "light", "porthole", "propeller", "rudder", "bell"],
  // The American Heritage's spec (R16): parts of her known aboard.
  heritage: ["paddlewheel", "rocking-chair", "putting-green", "stacks"],
  // The Carnival Triumph's spec (R17): she never sank, only a What if.
  triumph: ["name", "funnel", "slide", "propeller", "red-bag"],
  // The seas upgrades' spec (RB6): no wreck of their own, finds of their own.
  icon: ["name", "aquadome", "slides", "pod"],
  legend: ["name", "slides", "aquadome", "pod"],
  wonder: ["name", "ultimate-abyss", "aquatheater", "pod"],
  // The Endurance's spec (R10): her wreck as filmed in 2022.
  endurance: ["name", "wheel", "anchor", "porthole", "foremast", "sea-lily"],
  // The Andrea Doria's spec (R14): her wreck as divers find it today.
  doria: ["name", "statue", "bell", "china", "pool", "anemones", "nets"],
  // The Queen Elizabeth's spec (R11): as she lay after the fire, 1972.
  elizabeth: [
    "anchor",
    "propeller",
    "windows",
    "plaques",
    "funnels",
    "boilers",
  ],
  // The Queen Mary's spec (R12): she never sank, only a What if.
  mary: ["name", "funnels", "propeller", "anchor", "crows-nest"],
  vasa: ["cannon", "lion", "chest", "gunport-lid"],
  lexington: [
    "nameplate",
    "wildcat",
    "devastator",
    "dauntless",
    "stars",
    "gun",
  ],
  // The Felicity Ace's spec (R11): only what she certainly carried.
  felicity: ["name", "propeller", "porsche", "bentley", "lamborghini"],
  // The $1 Yacht's spec (R11): things seen in pictures of her.
  winterhaven: ["name", "wheel", "sink", "camera-mount", "windows"],
  // The Tokio Express's spec: her container's toys, as on her beach.
  tokio: [
    "octopus",
    "dragon",
    "flippers",
    "scuba-tank",
    "spear-gun",
    "life-preserver",
    "sea-grass",
    "shark",
  ],
  // The Queen Anne's Revenge's spec, "The dive" (the pretend chest is not
  // a find: `TREASURE_ID`).
  revenge: ["cannon", "book", "anchor", "bell", "gold", "plate"],
  // The Arabia's: dug up, not dived to (`lib/shipwreck/dig`).
  arabia: [
    "shoe",
    "boots",
    "china",
    "pickles",
    "buttons",
    "beads",
    "doorknob",
    "knife",
    "perfume",
    "hat",
    "axe",
    "doll",
  ],
  icecream: ["name", "cone", "chocolate-cone", "spoon", "sprinkles"],
};

/**
 * The specs' source lists, read from the specs themselves: the dive's
 * "Sources (URLs)", each later ship's "Sources:" (the Normandie's) and the
 * seas upgrades' "Sources (Release B)" (the giants' finds).
 */
function specSources(): Set<string> {
  const read = (name: string) =>
    readFileSync(
      join(__dirname, "../../../../docs/superpowers/specs", name),
      "utf8"
    );
  const block = (spec: string, heading: string) => {
    const from = spec.indexOf(heading);
    if (from < 0) throw new Error(`no ${heading}`);
    const to = spec.indexOf("\n## ", from);
    return spec.slice(from, to < 0 ? undefined : to);
  };
  const urls = (text: string) => text.match(/https:\/\/\S+/g) ?? [];
  const normandie = read("2026-12-06-shipwreck-normandie-design.md");
  const from = normandie.indexOf("\nSources:\n");
  const to = normandie.indexOf("\n\n", normandie.indexOf("- [", from));
  const arizona = read("2026-12-07-shipwreck-arizona-design.md");
  const aFrom = arizona.indexOf("\nSources:\n");
  const aTo = arizona.indexOf("\n\n", arizona.indexOf("- [", aFrom));
  return new Set([
    ...urls(arizona.slice(aFrom, aTo)),
    ...urls(
      block(read("2026-12-07-shipwreck-empress-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-08-shipwreck-heritage-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-10-shipwreck-triumph-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-11-shipwreck-endurance-design.md"), "## Sources")
    ),
    ...urls(block(read("2026-12-12-shipwreck-doria-design.md"), "## Sources")),
    ...urls(
      block(
        read("2026-12-12-shipwreck-queen-elizabeth-design.md"),
        "## Sources"
      )
    ),
    ...urls(
      block(read("2026-12-12-shipwreck-queen-mary-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-28-shipwreck-tokio-express-design.md"), "## Sources")
    ),
    ...urls(block(read("2026-12-13-shipwreck-vasa-design.md"), "## Sources")),
    ...urls(
      block(read("2026-12-13-shipwreck-lexington-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-14-shipwreck-felicity-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-15-shipwreck-dollar-yacht-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-28-shipwreck-revenge-design.md"), "## Sources")
    ),
    ...urls(block(read("2026-12-29-shipwreck-arabia-design.md"), "## Sources")),
    ...urls(
      block(read("2026-12-30-shipwreck-icecream-design.md"), "## Sources")
    ),
    ...urls(
      block(read("2026-12-05-shipwreck-dive-design.md"), "### Sources (URLs)")
    ),
    ...urls(normandie.slice(from, to)),
    ...urls(
      block(
        read("2026-12-09-shipwreck-seas-upgrades-design.md"),
        "### Sources (Release B)"
      )
    ),
  ]);
}

describe("dive finds against the spec", () => {
  it("has exactly the spec's find ids for each ship", () => {
    expect(Object.keys(DIVE_FINDS).sort()).toEqual(
      Object.keys(SPEC_FIND_IDS).sort()
    );
    for (const [ship, ids] of Object.entries(SPEC_FIND_IDS))
      expect(findsFor(ship as ShipId).map((f) => f.id)).toEqual(ids);
  });

  it("cites only URLs in the spec's sources list", () => {
    const listed = specSources();
    expect(listed.size).toBeGreaterThan(30);
    for (const finds of Object.values(DIVE_FINDS))
      for (const f of finds ?? []) expect(listed).toContain(f.source);
    for (const site of Object.values(DIVE_SITES))
      for (const s of site?.sources ?? []) expect(listed).toContain(s);
    for (const url of Object.values(DIVE_SOURCES))
      expect(listed).toContain(url);
  });
});

describe("dive sites", () => {
  it("has sources, an age in 0..1 and some visibility", () => {
    for (const [id, site] of Object.entries(DIVE_SITES)) {
      if (!site) continue;
      expect(site.story).toBe(id);
      expect(site.sources.length).toBeGreaterThanOrEqual(1);
      for (const s of site.sources) expect(s).toMatch(/^https:\/\/\S+$/);
      expect(site.age).toBeGreaterThanOrEqual(0);
      expect(site.age).toBeLessThanOrEqual(1);
      expect(site.water.visibilityM).toBeGreaterThan(0);
      expect(site.water.lightGoneM).toBeGreaterThan(0);
      expect(site.realDepthM).toBeGreaterThan(0);
      expect(site.realTripDown).toBe(realTripText(site.realDepthM));
      expect(site.intro.trim()).not.toBe("");
    }
  });

  it("says at the Endurance that her wreck is a monument: look, never touch", () => {
    expect(DIVE_SITES.endurance?.intro).toMatch(/protected monument/);
    expect(DIVE_SITES.endurance?.intro).toMatch(/never touch/);
  });

  it("says the Concordia was taken away in 2014", () => {
    expect(DIVE_SITES.concordia?.intro).toContain("2014");
  });

  it("gives nets only to the sourced wrecks", () => {
    for (const site of Object.values(DIVE_SITES))
      if (site && !["lusitania", "carpathia", "doria"].includes(site.story))
        expect(site.nets).toEqual([]);
    expect(DIVE_SITES.lusitania?.nets.length).toBeGreaterThan(0);
    // Trawl nets on the Andrea Doria's davits [NJS].
    expect(DIVE_SITES.doria?.nets.length).toBeGreaterThan(0);
  });

  it("loses the wood only on old salt-water wrecks", () => {
    // The Titanic's wooden wheelhouse is gone; her telemotor stands open.
    expect(DIVE_SITES.titanic?.woodGone).toBe(true);
    // Lake Superior's fresh water; the Concordia's two years; a story's 1972.
    expect(DIVE_SITES.fitzgerald?.woodGone).toBe(false);
    expect(DIVE_SITES.concordia?.woodGone).toBe(false);
    expect(DIVE_SITES.poseidon?.woodGone).toBe(false);
    for (const site of Object.values(DIVE_SITES))
      if (site?.woodGone) expect(site.age).toBeGreaterThanOrEqual(0.9);
    expect(siteFor("mary-rose" as ShipId, 500).woodGone).toBe(false);
  });

  it("falls back to plain dark water for a story without data", () => {
    const s = siteFor("mary-rose" as ShipId, 500);
    expect(s.story).toBe("mary-rose");
    expect(s.realDepthM).toBe(500);
    expect(s.life).toEqual([]);
    expect(s.nets).toEqual([]);
    expect(s.age).toBe(0.5);
    expect(s.water.visibilityM).toBeGreaterThan(0);
    expect(s.sources.length).toBeGreaterThanOrEqual(1);
    expect(siteFor("titanic", 500)).toBe(DIVE_SITES.titanic);
  });
});

describe("realTripText", () => {
  it("rounds kindly at 35 m a minute", () => {
    expect(realTripText(3800)).toBe("about 2 hours");
    expect(realTripText(4000)).toBe("about 2 hours");
    expect(realTripText(93)).toBe("about 3 minutes");
    expect(realTripText(120)).toBe("about 3 minutes");
    expect(realTripText(160)).toBe("about 5 minutes");
    expect(realTripText(35)).toBe("about a minute");
    expect(realTripText(20)).toBe("less than a minute");
    expect(realTripText(35 * 60)).toBe("about an hour");
    expect(realTripText(35 * 90)).toBe("about an hour and a half");
    expect(realTripText(35 * 42)).toBe("about 40 minutes");
    expect(realTripText(35 * 150)).toBe("about 2 and a half hours");
  });
});
