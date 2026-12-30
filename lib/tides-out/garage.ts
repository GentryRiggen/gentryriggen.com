import type { Stats } from "./drive";
import type { DriverId, PaintId, PartId, SecretId } from "./ids";
import { partLevel, type Progress } from "./progress";

/** What the parts do. Every level can be felt, and seen on the buggy. */
export const PARTS: Readonly<
  Record<PartId, { name: string; what: string; levels: readonly string[] }>
> = {
  engine: {
    name: "Engine",
    what: "Go faster",
    levels: ["Lawnmower", "Flat four", "Big bore", "V8", "Rocket science"],
  },
  tyres: {
    name: "Tyres",
    what: "Grip, hills and ice",
    levels: ["Baldies", "Chunky", "Paddles", "Monsters", "Moon wheels"],
  },
  springs: {
    name: "Springs",
    what: "Jump higher",
    levels: ["Mattress", "Coils", "Long travel", "Pogo", "Kangaroo"],
  },
  turbo: {
    name: "Turbo",
    what: "Longer, stronger boosts",
    levels: ["Fizzy pop", "Twin pipes", "Quad pipes", "Jet", "Dragon"],
  },
  magnet: {
    name: "Magnet",
    what: "Pearls come to you",
    levels: ["None", "Fridge magnet", "Horseshoe", "Scrapyard", "Black hole"],
  },
};

export function statsOf(p: Progress): Stats {
  const of = (part: PartId) => partLevel(p, part);
  const tyres = of("tyres");
  return {
    top: 53 + 4.2 * of("engine"),
    turbo: 1.4 + 0.045 * of("turbo"),
    tank: 1.9 + 0.65 * of("turbo"),
    grip: 4.2 + 0.7 * tyres,
    slip: 1 - 0.17 * tyres,
    drag: 1 - 0.16 * tyres,
    spring: 1 + 0.075 * of("springs"),
    reach: 6.5 + 3.4 * of("magnet"),
  };
}

export const PAINTS: Readonly<
  Record<PaintId, { name: string; body: number; stripe: number }>
> = {
  sunset: { name: "Sunset", body: 0xf2571a, stripe: 0xfff3dc },
  teal: { name: "Lagoon", body: 0x0e9c97, stripe: 0xffb52e },
  cream: { name: "Vanilla", body: 0xf6e7c4, stripe: 0xd8430c },
  cherry: { name: "Cherry", body: 0xc5162e, stripe: 0xffffff },
  lime: { name: "Lime", body: 0x86b81d, stripe: 0x12343b },
  midnight: { name: "Midnight", body: 0x16264d, stripe: 0xffb52e },
  violet: { name: "Grape", body: 0x6b3fa0, stripe: 0xffd9f0 },
  hotpink: { name: "Flamingo", body: 0xef4c8b, stripe: 0x12343b },
};

export const DRIVERS: Readonly<Record<DriverId, string>> = {
  duck: "Captain Duck",
  octopus: "Inky",
  crab: "Snips",
  diver: "Deep Dave",
};

export const SECRETS: Readonly<
  Record<SecretId, { name: string; fact: string }>
> = {
  bottle: {
    name: "Message in a bottle",
    fact: "One real message in a bottle waited 131 years before somebody found it.",
  },
  sock: {
    name: "The missing sock",
    fact: "So this is where they all go. It must be a giant's.",
  },
  tooth: {
    name: "Megalodon tooth",
    fact: "Megalodon was the biggest shark ever. Its teeth were as long as your hand.",
  },
  goldduck: {
    name: "The Golden Duck",
    fact: "In 1992 a ship lost 28,800 bath toys. People found the ducks on beaches for years.",
  },
  bell: {
    name: "Ship's bell",
    fact: "Sailors told the time by the bell: one ding for every half hour.",
  },
  wheel: {
    name: "Ship's wheel",
    fact: "On a big sailing ship in a storm, it could take eight people to hold the wheel.",
  },
  cannon: {
    name: "Old cannon",
    fact: "Divers found over 20 cannons on Blackbeard's real ship.",
  },
  cat: {
    name: "Lucky cat",
    fact: "In Japan, a waving cat is called a maneki-neko. It is waving you in, not goodbye!",
  },
  obsidian: {
    name: "Obsidian arrowhead",
    fact: "Obsidian is glass made by volcanoes. Its edge can be sharper than steel.",
  },
  trident: {
    name: "The Sea King's trident",
    fact: "In old Greek stories, Poseidon made earthquakes by banging his on the ground.",
  },
  boot: {
    name: "One hot boot",
    fact: "Water from deep-sea chimneys can be over 370 degrees. Hop!",
  },
  dragon: {
    name: "Stone dragon",
    fact: "Real sea dragons exist. They are cousins of the seahorse, and dads carry the eggs.",
  },
  mammoth: {
    name: "Mammoth tusk",
    fact: "Woolly mammoths were still alive when the Great Pyramid was built.",
  },
  snowglobe: {
    name: "Snow globe",
    fact: "Fishermen have pulled up all sorts of things. Somebody's holiday, for one.",
  },
  penguin: {
    name: "Knitted penguin",
    fact: "People really knit jumpers for little penguins, to keep them clean after oil spills.",
  },
  crown: {
    name: "The Snow Queen's crown",
    fact: "Fresh water freezes first, so ice from the sea hardly tastes of salt at all.",
  },
  lamp: {
    name: "Diver's lamp",
    fact: "Below about 1,000 metres there is no sunlight at all. Ever.",
  },
  telephone: {
    name: "Lost telephone",
    fact: "In France, bits of orange cat telephones washed up for 30 years before anyone knew why.",
  },
  ufo: {
    name: "A very small UFO",
    fact: "We have better maps of Mars than of the bottom of the sea.",
  },
  skull: {
    name: "The ship's cat",
    fact: "Cats sailed on nearly every old ship. They were in charge of the mice.",
  },
};
