import type { SecretId } from "./ids";

/** The lost things: each found one tells you something true. */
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
