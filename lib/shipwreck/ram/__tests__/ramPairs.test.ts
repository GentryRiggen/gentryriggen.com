import { SHIP_IDS, type ShipId, type ShipSpec } from "../../ships";
import { simulate } from "../../sim/run";
import { type RamFate, ramFate } from "../../story";
import type { SimTrack } from "../../sim/track";
import { APPROACH_MAX_M } from "../energy";
import { ramRun } from "../ramSpec";

/**
 * Every ship rams every other ship (ram mode) at the default hit (her
 * middle compartment, starboard, square on, the struck ship steaming):
 * both runs, the struck ship's and the rammer's, play to an end the sim
 * already has, with no NaN, and each fate is recorded below (a
 * regression net: a physics change that moves one updates the table and
 * the ram README together). A sims-lane test (jest.sims.js): 552 pairs,
 * 1,104 runs, a few minutes.
 *
 * Fates are the end card's (`ramFate`, `lib/shipwreck/story.ts`): "sank"
 * (any end but floating); "floor" (the sim ends her `floated` in Cowes
 * Roads at 40 minutes, but she broke in two, or both her ends rest on the
 * 20 m floor, or an end is down there with its deck under: in that shallow
 * sea she has sunk onto the bottom with her upperworks out, and the words
 * call her sunk); "capsized" (floated, but rolled past 90°: keel up or on
 * her side, 1.39); "filling" (the struck ship afloat when the night ended
 * with her water still rising, `SimTrack.stillFilling`, 1.52.2); "afloat"
 * (the rest: steady, or slowly enough that the shelter rule holds, R4).
 *
 * Each blow also uses the whole of Minorsky's steel (R_T), unless the
 * approach reached `APPROACH_MAX_M`; `LIMITED` lists the pairs that do
 * (so a change that moves one shows).
 */

type Fate = RamFate;

/** [struck ship's fate, rammer's fate] by "rammer>target". */
const FATES: Record<string, [Fate, Fate]> = {};
const set = (r: ShipId, targets: Partial<Record<ShipId, Fate>>) => {
  for (const t of SHIP_IDS)
    if (t !== r) FATES[`${r}>${t}`] = [targets[t] ?? "afloat", "afloat"];
};
// The Icon of the Seas (1.35) as the target: she lists 11–16° and settles
// onto the floor from every rammer but the Lusitania and the Carpathia,
// which leave her afloat at about 13°.
set("titanic", { lusitania: "floor", fitzgerald: "sank", icon: "floor" });
set("olympic", { lusitania: "floor", fitzgerald: "sank", icon: "floor" });
set("lusitania", { fitzgerald: "sank", carpathia: "floor" });
set("fitzgerald", { lusitania: "floor", icon: "floor" });
set("carpathia", { lusitania: "floor", fitzgerald: "sank" });
const SINK_THREE: Partial<Record<ShipId, Fate>> = {
  lusitania: "floor",
  fitzgerald: "sank",
  carpathia: "floor",
};
set("britannic", { ...SINK_THREE, icon: "floor" });
set("concordia", { ...SINK_THREE, icon: "floor" });
set("poseidon", { ...SINK_THREE, icon: "floor" });
// The Queen Elizabeth (1.47, about 83,000 t at 28.5 knots) as the
// rammer (added in 2.0: 1.47 left her out of this table).
set("elizabeth", {
  lusitania: "floor",
  carpathia: "floor",
  fitzgerald: "sank",
  icon: "floor",
  legend: "floor",
  arizona: "sank",
});
// The Icon (about 110,000 t at 22 knots) as the rammer: she sends the
// Lusitania, the Carpathia and the Poseidon to the floor, sinks the
// Fitzgerald and floats the rest home. The Normandie (her hole the
// deepest any bow gives her, 294 m² under water) is still filling when
// the night ends (about 17,100 t, list 1°): "filling", not afloat
// (1.52.2; 2.0 called her afloat).
set("icon", {
  lusitania: "floor",
  carpathia: "floor",
  poseidon: "floor",
  fitzgerald: "sank",
  normandie: "filling",
});
// The Normandie (1.36) as the rammer, at her 29 knots: she sends the
// Lusitania, the Carpathia and the Icon to the floor and sinks the
// Fitzgerald. As the target (stopped or at 16 knots, her 313 m beside
// every rammer) she takes about 14,400 t into her middle and floats on.
set("normandie", {
  lusitania: "floor",
  fitzgerald: "sank",
  carpathia: "floor",
  icon: "floor",
});
// The Arizona (1.37) as the target, moored-out at 16 knots: an old
// battleship with ten full-width spaces and 4 m of freeboard, she rolls
// over and sinks from every blow into her middle but the Lusitania's and
// the Concordia's (as the Oklahoma rolled over that morning). As the rammer at her 21 knots she
// floors the Lusitania, the Carpathia and the Icon and sinks the
// Fitzgerald, and the deepest crushes of her own bow (into the
// Fitzgerald, the Poseidon and the Icon) sink her too.
// The Empress of Ireland (1.38) as the rammer, at her 18 knots: she
// floors the Lusitania and sinks the Fitzgerald and the Storstad. The
// Storstad as the rammer, at her 10 knots: she floors the Lusitania and
// the Empress and sinks the Fitzgerald; her shelter-decked bow crushes
// only her fore peak, so she floats home from every blow.
set("empress", {
  lusitania: "floor",
  storstad: "sank",
  fitzgerald: "sank",
});
set("storstad", { lusitania: "floor", empress: "floor", fitzgerald: "sank" });
// The Carnival Triumph (1.43) as the rammer, at her 21 knots: she floors
// the Lusitania, the Empress, the Carpathia and the Icon-class sisters and
// sinks the Fitzgerald, the Storstad and the Arizona; her bow takes in
// 2,000–4,800 t (43,500 t from the three she sinks: the shallow sea's
// floor holds her) and she floats home. As the target, every bow floods
// her middle (6,400–14,300 t) and she floats on, level.
set("triumph", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "floor",
  icon: "floor",
  arizona: "sank",
});
for (const r of [
  "titanic",
  "olympic",
  "empress",
  "storstad",
  "fitzgerald",
  "carpathia",
  "britannic",
  "poseidon",
  "icon",
  "normandie",
] as const)
  FATES[`${r}>arizona`] = ["sank", "afloat"];
set("arizona", {
  lusitania: "floor",
  fitzgerald: "sank",
  carpathia: "floor",
  icon: "floor",
});
FATES["arizona>fitzgerald"] = ["sank", "sank"];
FATES["arizona>poseidon"] = ["afloat", "sank"];
FATES["arizona>icon"] = ["floor", "sank"];
// The Empress (1.38) as the target, at 16 knots: every rammer floods her
// middle and both her ends rest on the 20 m floor. The Storstad as the
// target: a laden collier with her bulkheads to the upper deck, about 1 m
// over her waterline, she sinks from every blow into her machinery, in
// 5–9 minutes.
for (const r of SHIP_IDS) {
  if (r !== "empress") FATES[`${r}>empress`] = ["floor", "afloat"];
  if (r !== "storstad") FATES[`${r}>storstad`] = ["sank", "afloat"];
}
// The American Heritage (1.39) as the target, at her 12 knots: a riverboat
// 3.6 m deep, every bow rolls her keel up, the Storstad's 1 m blow too,
// and she floats there on her tall upperworks (the sim's "floated", which
// the end card calls "capsized": rolled past 90°, not afloat).
// As the rammer at her 12 knots her light bow crushes 2–4 m and takes at
// most 32 t: she floors only the Empress (whose middle every rammer
// floods), and the Storstad floats. The Atlantic Asphalt (1.39) as the
// target: an empty double-hulled tanker, she takes 6,300–21,500 t into
// her cargo tanks and floats home from every bow. As the rammer at her
// 13 knots she floors the Lusitania and the Empress and sinks the
// Fitzgerald, the Storstad and the Arizona; her bow crushes 5–13 m into
// her forward cargo tanks and fore peak, about 380 t, and she floats.
set("heritage", { empress: "floor" });
FATES["heritage>storstad"] = ["afloat", "afloat"];
set("asphalt", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  arizona: "sank",
});
// Every bow (the Atlantic Asphalt's too) leaves the Heritage keel up.
for (const r of SHIP_IDS)
  if (r !== "heritage") FATES[`${r}>heritage`] = ["capsized", "afloat"];
// But the Carnival Triumph's: her raked stem holes the Heritage only over
// the water (no square metre under it), and she floats on, upright.
FATES["triumph>heritage"] = ["afloat", "afloat"];

/** The pairs whose approach reaches `APPROACH_MAX_M` before using all of
 *  R_T: a tall bow into the low, narrow Fitzgerald, holed to her
 *  centreline at every height it meets, with few of the rammer's own
 *  decks in her side's heights left to crush. The Icon and the Poseidon
 *  (1.35) are the two big cruise ships: her flared bow and their deep
 *  sides hold the approach to its limit both ways. */
const LIMITED = new Set([
  // The Queen Elizabeth (1.47, added in 2.0): her blow outruns the
  // approach limit into all but the Lusitania, the Empress, the
  // Carpathia, the Concordia, the Heritage, the Normandie, the
  // Endurance, the Doria and the Stockholm.
  "elizabeth>titanic",
  "elizabeth>olympic",
  "elizabeth>storstad",
  "elizabeth>fitzgerald",
  "elizabeth>britannic",
  "elizabeth>poseidon",
  "elizabeth>triumph",
  "elizabeth>icon",
  "elizabeth>legend",
  "elizabeth>wonder",
  "elizabeth>asphalt",
  "elizabeth>arizona",
  "lusitania>fitzgerald",
  "concordia>fitzgerald",
  "poseidon>fitzgerald",
  "icon>fitzgerald",
  "icon>poseidon",
  "poseidon>icon",
  // The Normandie's 29 knots (1.36): her blow outruns the approach limit
  // into every ship but the Lusitania, the Carpathia and the Concordia
  // (whose sides take the whole of it).
  "normandie>titanic",
  "normandie>olympic",
  "normandie>fitzgerald",
  "normandie>britannic",
  "normandie>poseidon",
  "normandie>icon",
  // The Arizona (1.37): her bulges and narrow ends hold the big ships'
  // blows to the approach limit.
  "poseidon>arizona",
  "icon>arizona",
  "normandie>arizona",
  // The Storstad (1.38): the tall, fast bows go through her.
  "poseidon>storstad",
  "icon>storstad",
  "normandie>storstad",
  // The Atlantic Asphalt (1.39): the big cruise ships' blows and the
  // Normandie's outrun the limit. (Into the American Heritage they no
  // longer do: her deck 2 house stands in the blow, `ramSideTopZ`.)
  "poseidon>asphalt",
  "icon>asphalt",
  "normandie>asphalt",
  // The Carnival Triumph (1.43): her flared bow into the Fitzgerald, the
  // Icon and the Arizona, and the Poseidon's, the Icon's and the
  // Normandie's into her, reach the limit.
  "triumph>fitzgerald",
  "triumph>icon",
  "triumph>arizona",
  "poseidon>triumph",
  "icon>triumph",
  "normandie>triumph",
]);

// The Legend of the Seas (1.40), the Icon's sister in steel (same hull,
// mass, bow and 22 knots): every blow she gives or takes with another
// ship is the Icon's.
const sister = (id: string) => (id === "icon" ? "legend" : id);
const withOther = (key: string) => {
  const [r, t] = key.split(">");
  return (r === "icon") !== (t === "icon") && r !== "legend" && t !== "legend"
    ? `${sister(r)}>${sister(t)}`
    : null;
};
for (const key of Object.keys(FATES)) {
  const hers = withOther(key);
  if (hers) FATES[hers] = FATES[key];
}
for (const key of [...LIMITED]) {
  const hers = withOther(key);
  if (hers) LIMITED.add(hers);
}
// The sisters into each other: the struck one lists about 11° and settles
// onto the 20 m floor, the rammer floats home; the flared bow and the
// deep side hold the approach to its limit (as the Icon and the Poseidon).
FATES["icon>legend"] = ["floor", "afloat"];
FATES["legend>icon"] = ["floor", "afloat"];
LIMITED.add("icon>legend");
LIMITED.add("legend>icon");

// The Wonder of the Seas (1.40), about 100,000 t at 22 knots, with a
// raked, flared bow whose foremost point stands 13 m over her waterline:
// her blows go through to the struck ship's centreline and on to the
// approach limit before using the whole of R_T into every ship but the
// Concordia, the Normandie and the riverboat; the big cruise ships' and
// the Normandie's and the Arizona's blows into her reach it too.
for (const t of [
  "titanic",
  "olympic",
  "lusitania",
  "empress",
  "storstad",
  "fitzgerald",
  "carpathia",
  "britannic",
  "poseidon",
  "icon",
  "legend",
  "asphalt",
  "arizona",
  "triumph",
])
  LIMITED.add(`wonder>${t}`);
LIMITED.add("triumph>wonder");
for (const r of ["poseidon", "icon", "legend", "normandie"])
  LIMITED.add(`${r}>wonder`);
// Struck, at 16 knots, she takes 10,000–32,000 t into her middle, lists up
// to 23° and floats on from every bow; the Arizona's deepest crush sinks
// the Arizona. As the rammer she floors the Lusitania, the Empress, the
// Carpathia and her Icon-class cousins, sinks the Fitzgerald and the
// Storstad, rolls the Heritage keel up, and floats home (about 5,700 t in
// her crushed bow).
set("wonder", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "floor",
  icon: "floor",
  legend: "floor",
  heritage: "capsized",
});
FATES["arizona>wonder"] = ["afloat", "sank"];

// The Endurance (1.44), 617 t of wood at her 10.2 knots. As the rammer
// her blow's energy is under Minorsky's threshold (`damagedSteelM3`):
// she dents nobody and nobody is holed, so both float on. As the target
// (at 16 knots) a light ship gives way to the blow: the Storstad's, the
// Carpathia's, the Fitzgerald's, the Heritage's and the Atlantic
// Asphalt's blows are under the threshold too and hole nothing; every
// other bow holes her (1–29 m² under her waterline) and she sinks in
// 17–18 minutes, but for the Empress's shallow 0.8 m crush, which she
// floats with (112 t aboard).
const NOT_HOLED = new Set<string>([
  ...SHIP_IDS.filter((t) => t !== "endurance").map((t) => `endurance>${t}`),
  "storstad>endurance",
  "carpathia>endurance",
  "fitzgerald>endurance",
  "heritage>endurance",
  "asphalt>endurance",
]);
for (const r of SHIP_IDS) {
  if (r === "endurance") continue;
  FATES[`endurance>${r}`] = ["afloat", "afloat"];
  FATES[`${r}>endurance`] = NOT_HOLED.has(`${r}>endurance`)
    ? ["afloat", "afloat"]
    : ["sank", "afloat"];
}
FATES["empress>endurance"] = ["afloat", "afloat"];

// The Andrea Doria (1.45) as the rammer, at her 23 knots: she floors the
// Lusitania, the Empress, the Carpathia, the Icon-class sisters and the
// Poseidon, sinks the Fitzgerald, the Storstad, the Stockholm, the Arizona
// and the Endurance, rolls the Heritage keel up, and floats home (400 to
// 5,000 t in her bow). The Stockholm (1.45) as the rammer, at her 17
// knots: she floors the Lusitania and the Empress, sinks the Fitzgerald,
// the Storstad and the Arizona, rolls the Heritage keel up, and floats
// home (50 to 1,400 t in her bow); her blow into the Endurance is under
// Minorsky's threshold.
set("doria", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "floor",
  poseidon: "floor",
  icon: "floor",
  legend: "floor",
  heritage: "capsized",
  arizona: "sank",
  endurance: "sank",
  stockholm: "sank",
});
set("stockholm", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  heritage: "capsized",
  arizona: "sank",
});
NOT_HOLED.add("stockholm>endurance");
// The Doria as the target, at 16 knots: every bow floods her middle
// (about 13,400 t) and she floats on, level. The Stockholm as the target:
// a 1940s motor liner with her bulkheads to her main deck, she sinks in 5
// minutes from every blow into her middle but the Storstad's, the
// Heritage's and the Endurance's.
for (const r of SHIP_IDS) {
  if (r !== "doria" && r !== "stockholm") {
    FATES[`${r}>doria`] = ["afloat", "afloat"];
    FATES[`${r}>stockholm`] = ["sank", "afloat"];
  }
}
FATES["storstad>stockholm"] = ["afloat", "afloat"];
FATES["heritage>stockholm"] = ["afloat", "afloat"];
FATES["endurance>stockholm"] = ["afloat", "afloat"];
// The tall, fast bows into the Stockholm and the Wonder's into the Doria
// reach the approach limit.
for (const key of [
  "poseidon>stockholm",
  "triumph>stockholm",
  "icon>stockholm",
  "legend>stockholm",
  "wonder>stockholm",
  "normandie>stockholm",
  "wonder>doria",
])
  LIMITED.add(key);
// The Queen Mary (1.52) as the rammer, at her 28.5 knots and her loaded
// 1942 78,642 t (heavier than her sister's light 1972 condition): she
// floors the Lusitania, the Empress, the Carpathia, the Poseidon and the
// Icon-class ships, sinks the Storstad, the Fitzgerald, the Arizona, the
// Endurance and the Stockholm, rolls the Heritage keel up, and floats
// home; into the Fitzgerald, the Poseidon, the Triumph, the Icon-class
// ships, the Wonder and the Arizona her blow reaches the approach limit.
// As the target, at 16 knots, every bow floods her middle and she floats
// on.
set("mary", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "floor",
  poseidon: "floor",
  icon: "floor",
  legend: "floor",
  wonder: "floor",
  heritage: "capsized",
  arizona: "sank",
  endurance: "sank",
  stockholm: "sank",
});
for (const r of SHIP_IDS)
  if (r !== "mary") FATES[`${r}>mary`] = ["afloat", "afloat"];
for (const t of [
  "fitzgerald",
  "poseidon",
  "triumph",
  "icon",
  "legend",
  "wonder",
  "arizona",
])
  LIMITED.add(`mary>${t}`);
/** Pairs whose steel swept jumps where the approach stops (the search
 *  lands on the step), so it uses all of R_T but 0.1%: the Stockholm's bow
 *  into the Poseidon (1.45). */
const STEPPED = new Set(["stockholm>poseidon"]);

// The shelter waits for her water (2.0, `ramShelterHolds` in
// `sim/run.ts`): Cowes Roads at 40 minutes no longer calls a struck ship
// afloat while she is still filling. Struck at 16 knots, the Poseidon
// (7,500 to 16,000 t more in the five minutes before 40 from the bigger
// bows) and the Wonder (about 150 t more, listing 13°) were called afloat;
// run on, they rest on the 20 m floor, the Poseidon by 46 to 72 minutes,
// the Wonder by 84 to 116 with about 50,000 t aboard and a 28° list. So
// does the Lusitania from the Heritage's bow (7,000 t more in those five
// minutes), and the Icon class from the Atlantic Asphalt's. The smaller
// bows (the Carpathia's, the Storstad's, the Heritage's, the Doria's, the
// Endurance's; into the Wonder, the Lusitania's, the Empress's and the
// Stockholm's too) leave them settled or filling slowly, and afloat.
for (const r of [
  "titanic",
  "olympic",
  "lusitania",
  "empress",
  "fitzgerald",
  "britannic",
  "concordia",
  "normandie",
  "arizona",
  "triumph",
  "wonder",
  "asphalt",
  "stockholm",
  "elizabeth",
] as const)
  FATES[`${r}>poseidon`] = ["floor", FATES[`${r}>poseidon`]?.[1] ?? "afloat"];
for (const r of [
  "titanic",
  "olympic",
  "fitzgerald",
  "britannic",
  "concordia",
  "poseidon",
  "icon",
  "legend",
  "normandie",
  "arizona",
  "triumph",
  "asphalt",
  "elizabeth",
] as const)
  FATES[`${r}>wonder`] = ["floor", FATES[`${r}>wonder`]?.[1] ?? "afloat"];
FATES["heritage>lusitania"] = ["floor", "afloat"];
FATES["asphalt>icon"] = ["floor", "afloat"];
FATES["asphalt>legend"] = ["floor", "afloat"];

// The Vasa (1.55, about 1,210 t at her 6 knots under sail) as the
// rammer: her oak bow's blow is under Minorsky's threshold into every
// ship, so she holes none and floats on. As the target, at 16 knots: one
// open hold from stem to stern, so every bow that holes her sinks her but
// the Atlantic Asphalt's (a small hole high in her side); the Storstad's,
// the Heritage's and the Endurance's blows are under the threshold.
for (const t of SHIP_IDS)
  if (t !== "vasa") {
    FATES[`vasa>${t}`] = ["afloat", "afloat"];
    NOT_HOLED.add(`vasa>${t}`);
    FATES[`${t}>vasa`] = ["sank", "afloat"];
  }
for (const r of ["storstad", "heritage", "endurance"] as const) {
  FATES[`${r}>vasa`] = ["afloat", "afloat"];
  NOT_HOLED.add(`${r}>vasa`);
}
FATES["asphalt>vasa"] = ["afloat", "afloat"];

// The Lexington (1.61, about 43,600 t at her 33 knots) as the rammer: her
// long battlecruiser bow reaches the approach limit into every ship but
// the Empress, the Carpathia, the Heritage, the Endurance, the Doria, the
// Stockholm and the Vasa; she floors the Lusitania, the Empress, the
// Carpathia, the Poseidon and the Icon-class sisters, sinks the
// Storstad, the Fitzgerald, the Arizona, the Endurance, the Stockholm and
// the Vasa, rolls the Heritage keel up, and floats home (about 6,300 t in
// her crushed bow, rechecked with her 1.62 bulkheads; about 1,800 t after the Heritage
// and the Vasa, 200 t after the Endurance). As the target, see below.
set("lexington", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "floor",
  poseidon: "floor",
  icon: "floor",
  legend: "floor",
  heritage: "capsized",
  arizona: "sank",
  endurance: "sank",
  stockholm: "sank",
  vasa: "sank",
});
// Her bulkheads reach her hangar deck in ram mode (as built, 1.62): no
// bow's hole floods over them, and she floats on.
for (const r of SHIP_IDS)
  if (r !== "lexington") FATES[`${r}>lexington`] = ["afloat", "afloat"];
for (const t of [
  "titanic",
  "olympic",
  "lusitania",
  "storstad",
  "fitzgerald",
  "britannic",
  "concordia",
  "poseidon",
  "triumph",
  "icon",
  "legend",
  "wonder",
  "asphalt",
  "normandie",
  "arizona",
  "elizabeth",
  "mary",
])
  LIMITED.add(`lexington>${t}`);
for (const r of ["poseidon", "icon", "legend", "wonder", "normandie"])
  LIMITED.add(`${r}>lexington`);
LIMITED.add("elizabeth>lexington");
LIMITED.add("mary>lexington");

// The Felicity Ace (1.64, about 39,000 t at her 22.3 knots) as the
// rammer: she floors the Lusitania, the Empress, the Carpathia, the
// Poseidon, the Arizona, the Icon-class sisters and the Wonder, sinks the
// Storstad, the Fitzgerald, the Endurance, the Stockholm and the Vasa and
// rolls the Heritage keel up. Her bluff bow takes in 11,000-14,000 t, and
// she floats home from all but the three biggest (the sisters and the
// Wonder), whose deep crush of her bow lays her on her side on the 20 m
// floor. As the target, at 16 knots: a car carrier's car decks are open
// from end to end over a freeboard deck 3.2 m over her waterline (her
// spec's R5), so any bow that holes her deep settles her onto the floor,
// upright; the Heritage's small hole leaves her afloat, and the
// Endurance's and the Vasa's blows are under the threshold.
set("felicity", {
  lusitania: "floor",
  empress: "floor",
  storstad: "sank",
  fitzgerald: "sank",
  carpathia: "floor",
  poseidon: "floor",
  heritage: "capsized",
  arizona: "floor",
  endurance: "sank",
  stockholm: "sank",
  vasa: "sank",
});
for (const t of ["icon", "legend", "wonder"])
  FATES[`felicity>${t}`] = ["floor", "floor"];
for (const r of SHIP_IDS)
  if (r !== "felicity")
    FATES[`${r}>felicity`] = [
      ["heritage", "endurance", "vasa"].includes(r) ? "afloat" : "floor",
      "afloat",
    ];
for (const r of [
  "poseidon",
  "triumph",
  "icon",
  "legend",
  "wonder",
  "normandie",
  "elizabeth",
  "mary",
  "lexington",
])
  LIMITED.add(`${r}>felicity`);

// The $1 Yacht (22 t, 17 m). As the rammer she only bonks: her own 12
// knots are nothing to a ship, so nobody is holed and both float on. As the
// target she is so light that she is mostly pushed along (3.6 MJ at most),
// but her thin hull breaks by its own line (`ramHull`): every big ship's
// full-speed bow goes to her middle and she is gone in one to three
// minutes, while the rammer's bow takes no harm. The Storstad, the American
// Heritage and the Endurance crack her only over the water, and the Vasa's
// 0.12 MJ is under even her threshold: she floats on.
for (const t of SHIP_IDS)
  if (t !== "winterhaven") {
    FATES[`winterhaven>${t}`] = ["afloat", "afloat"];
    NOT_HOLED.add(`winterhaven>${t}`);
    LIMITED.delete(`winterhaven>${t}`);
    const floats = ["storstad", "heritage", "endurance", "vasa"].includes(t);
    FATES[`${t}>winterhaven`] = [floats ? "afloat" : "sank", "afloat"];
    LIMITED.delete(`${t}>winterhaven`);
    if (t === "vasa") NOT_HOLED.add(`${t}>winterhaven`);
    else NOT_HOLED.delete(`${t}>winterhaven`);
  }

const ENDS = ["floated", "sank", "aground", "capsized"];

function run(spec: ShipSpec): SimTrack {
  const tr = simulate(spec, spec.realNight, { portholesOpen: true });
  expect(ENDS).toContain(tr.outcome);
  expect(tr.frames.length).toBeGreaterThan(10);
  for (const f of tr.frames) {
    expect(Number.isFinite(f.waterAboardT)).toBe(true);
    for (const b of f.bodies) {
      expect(Number.isFinite(b.z)).toBe(true);
      expect(Number.isFinite(b.roll)).toBe(true);
      expect(Number.isFinite(b.pitch)).toBe(true);
    }
  }
  if (tr.outcome === "sank") expect(tr.sankAtT).not.toBeNull();
  return tr;
}

const fateOf = ramFate;

function line(tr: SimTrack): string {
  const f = tr.frames[tr.frames.length - 1];
  const steady = tr.events.some((e) => e.kind === "floating-steady");
  const when =
    tr.sankAtT !== null ? ` at ${Math.round(tr.sankAtT / 60)} min` : "";
  return `${fateOf(tr)}${when}${steady ? ", steady" : ""} (${Math.round(
    f.waterAboardT
  )} t, list ${Math.abs(f.listDeg).toFixed(1)}°)`;
}

const rows: string[] = [];
const PAIRS: [ShipId, ShipId][] = [];
for (const r of SHIP_IDS)
  for (const t of SHIP_IDS) if (r !== t) PAIRS.push([r, t]);

describe("every ship rams every ship (ram mode)", () => {
  afterAll(() => {
    if (process.env.RAM_TABLE) process.stdout.write(rows.join("\n") + "\n");
  });

  it.each(PAIRS)("%s rams the %s", (r, t) => {
    const ram = ramRun(t, r);
    const target = run(ram.target);
    const rammer = run(ram.rammer!);
    const d = ram.damage!;
    // A blow this hard always holes her, and her own bow floods; but a
    // blow under Minorsky's threshold (the Endurance's, `NOT_HOLED`)
    // holes nothing.
    if (NOT_HOLED.has(`${r}>${t}`)) {
      expect(d.holed).toBe(false);
      expect(ram.target.realNight).toEqual([]);
    } else {
      expect(d.holed).toBe(true);
      expect(ram.target.realNight.length).toBeGreaterThan(0);
    }
    // The whole of R_T, or the approach limit reached and reported.
    if (LIMITED.has(`${r}>${t}`)) {
      expect(d.approachM).toBeCloseTo(APPROACH_MAX_M, 6);
      expect(d.absorbedFraction).toBeLessThan(1);
    } else if (STEPPED.has(`${r}>${t}`)) {
      expect(d.absorbedFraction).toBeGreaterThan(0.999);
    } else expect(d.absorbedFraction).toBeCloseTo(1, 3);
    const area = ram.target.realNight.reduce((s, o) => s + o.areaM2, 0);
    rows.push(
      `| ${r} | ${t} | ${d.penetrationM.toFixed(1)} | ${d.reachM.toFixed(
        1
      )} | ${area.toFixed(0)} | ${d.hole.underwaterM2.toFixed(
        0
      )} | ${d.absorbedFraction.toFixed(2)} | ${line(target)} | ${line(rammer)} |`
    );
    expect([fateOf(target), fateOf(rammer)]).toEqual(FATES[`${r}>${t}`]);
  });
});
