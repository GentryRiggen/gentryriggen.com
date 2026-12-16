/**
 * The only names a player goes by to others. Nothing typed ever leaves the
 * device: a shared deck holds an index into this list, which firestore.rules
 * bounds by its length (a test keeps them in step). Only append, so a shared
 * deck keeps its callsign. Nothing here may read as a real name, name or
 * gender anyone, or make a rude pair with "Sergeant" or "Private".
 */
export const CALLSIGNS: readonly string[] = [
  "Foxglove",
  "Tin Cup",
  "Static",
  "Lantern",
  "Magpie",
  "Cobalt",
  "Driftwood",
  "Halfmoon",
  "Kestrel",
  "Brickyard",
  "Paper Crane",
  "Saltwater",
  "Juniper",
  "Night Bus",
  "Copperhead",
  "Snowplough",
  "Pebbles",
  "Thistle",
  "Long Shadow",
  "Firefly",
  "Cinder",
  "Waypoint",
  "Tumbleweed",
  "Quicksilver",
  "Badger",
  "Low Tide",
  "Biscuit",
  "Sparrowhawk",
  "Flint",
  "Porch Light",
  "Crow's Nest",
  "Tangerine",
  "Windmill",
  "Gravel",
  "Echo Park",
  "Moonshot",
  "Pinwheel",
  "Old Maps",
  "Sundial",
  "Wolfhound",
  "Treehouse",
  "Blue Monday",
  "Tugboat",
  "Nettle",
  "Comet",
  "Wildcard",
  "Seven Bells",
  "Pepper",
  "Lighthouse",
  "Harvest",
  "Jackdaw",
  "Skylark",
  "Tin Roof",
  "Underdog",
  "Clockwork",
  "Maple",
  "Back Road",
  "Zigzag",
  "Ironwood",
  "Puddles",
  "North Star",
  "Cricket",
  "Dandelion",
  "Freight Train",
  "Osprey",
  "Cardboard",
  "Sandstorm",
  "Bramble",
  "Early Bird",
  "Mosaic",
  "Kingfisher",
  "Heron",
  "Rainmaker",
  "Scarecrow",
  "Gadget",
  "Canyon",
  "Afterglow",
  "Otter",
  "Third Gear",
  "Hailstone",
  "Barnacle",
  "Compass",
  "Robin's Egg",
  "Thunderhead",
  "Loose Change",
  "Mistral",
  "Grasshopper",
  "Campfire",
  "Nightjar",
  "Domino",
  "Riverbed",
  "Sawdust",
  "Meteor",
  "Cloudberry",
  "Homemade",
  "Falcon",
  "Pocket Watch",
  "Sidewinder",
  "Larkspur",
  "Icebox",
  "Bandit",
  "Red Kite",
  "Anchor",
  "Tornado",
  "Signal Box",
  "Hedgehog",
  "Northbound",
  "Velvet",
  "Beacon",
  "Rhubarb",
  "Hummingbird",
  "Iron Kettle",
  "Starling",
  "Detour",
  "Mudlark",
  "Cold Front",
  "Walnut",
  "Raven",
  "Last Bus Home",
  "Sunflower",
];

export function isCallsign(v: unknown): v is number {
  return (
    typeof v === "number" &&
    Number.isInteger(v) &&
    v >= 0 &&
    v < CALLSIGNS.length
  );
}

export function callsignOf(index: number): string {
  return CALLSIGNS[index] ?? CALLSIGNS[0];
}

/** A callsign at random, never the one given. */
export function pickCallsign(
  random: () => number,
  not: number | null = null
): number {
  const i = Math.floor(random() * (CALLSIGNS.length - (not === null ? 0 : 1)));
  return not !== null && i >= not ? i + 1 : i;
}
