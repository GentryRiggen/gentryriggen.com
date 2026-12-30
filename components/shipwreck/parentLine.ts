import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import { showsPeople } from "@/lib/shipwreck/people/boatPeople";
import { rescuersFor } from "@/lib/shipwreck/people/rescue";
import { ASKED_ONLY, showsInWater } from "@/lib/shipwreck/people/splashWindow";
import { defaultWreckOf, getShip, SHIP_IDS } from "@/lib/shipwreck/ships";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";

/** Nobody is shown aboard: a ship on the list, or the choice "Off". */
const ONLY_SHIP = "This game shows only the ship.";
/** Only the lifeboats' people (1.77), in a story that lowers them. */
const IN_BOATS =
  "This game shows people getting away in her lifeboats, never anyone hurt.";
/** And those who come off her into the water (1.78). */
const BOATS_AND_WATER =
  "This game shows people getting away in her lifeboats, and others jumping or sliding into the water. Small boats pick up every one of them, and nobody is ever shown hurt.";
/** ... in a story that lowers no lifeboats. */
const WATER =
  "This game shows people jumping or sliding into the water. Small boats pick up every one of them, and nobody is ever shown hurt.";
/** Everybody jumps (1.80). */
const EVERYONE =
  "This game shows everybody jumping or sliding into the water and bobbing about in lifejackets. Then a big ship comes and picks up every one of them, which is made up, and nobody is ever shown hurt.";
/** ... in a real story whose people had lifeboats. */
const NOT_THE_BOATS =
  "Really, people got into her lifeboats; here those row off with just their crews.";
/** ... off a ship whose people really all stayed safe aboard (1.81). */
const FOR_FUN =
  "Then everybody jumps into the water just for fun, and a big ship comes and picks up every one of them. That never really happened, and nobody is ever shown hurt.";
/** ... with nothing else of her people to tell (the Queen Mary, 1.84). */
const JUST_FOR_FUN =
  "In this game everybody jumps into the water just for fun, and a big ship comes and picks up every one of them. That never really happened, and nobody is ever shown hurt.";
/** ... in a real loss with nobody else shown (1.86). */
const PRETEND =
  "In this game everybody jumps or slides into the water, and a big ship comes and picks up every one of them. That part is made up, and nobody is ever shown hurt.";
/** ... when another ship bumps in, which may not sink her. */
const WATER_IF =
  "If she tips over or sinks, this game shows people jumping or sliding into the water. Small boats pick up every one of them, and nobody is ever shown hurt.";
/** Her crew had left days before (the Felicity Ace): the rest is pretend. */
const FELICITY = {
  boats:
    "This game shows her crew getting away in the lifeboat, never anyone hurt.",
  splash:
    "This game shows her crew getting away in the lifeboat. The people who slide into the water at the end are made up: really everyone had left her days before. Small boats pick up every one of them, and nobody is ever shown hurt.",
};
/** The stories where people are safe some other way. */
const RAIL = "This game shows some of her passengers at the rail, all safe.";
const ON_ICE = "This game shows her crew safe on the ice.";
const TENTS =
  "This game shows people camping on her decks, all safe, and keeps the yucky parts silly.";
/** Nobody shown, where that is not just `ONLY_SHIP`. */
const WITHOUT_PEOPLE: Partial<Record<ShipId, string>> = {
  triumph: "This game shows only the ship, and keeps the yucky parts silly.",
  felicity: "This game shows only the ship and the cars.",
  lexington: "This game shows only the ship and the planes.",
  // (Her own five people are always there.)
  winterhaven: "Everyone gets off safely.",
  icecream: "Everyone gets off safely, with a spoon.",
  tokio: "This game shows only the ship, the containers and the toys.",
};
const PEOPLE = "{people}";

/** Her facts; `PEOPLE` is where what this game shows of people goes. */
const FACTS: Record<ShipId, string> = {
  titanic: `Based on the real sinking of the Titanic in 1912. More than 1,500 people died. ${PEOPLE} Real help came too late for most of them. You can walk her open decks and some of her rooms.`,
  olympic: `This is the Olympic, the Titanic's older sister, in 1911. The navy cruiser HMS Hawke crashed into her near Southampton; nobody was hurt, and she was mended. ${PEOPLE} You can walk her open decks and some of her rooms.`,
  lusitania: `This is the Lusitania in 1915. A torpedo sank her in 18 minutes during the First World War, and more than 1,190 people died. ${PEOPLE} You can walk her open decks.`,
  empress: `This is the Empress of Ireland in 1914. In fog on the St. Lawrence River in Canada, the coal ship Storstad crashed into her side, and she sank in about 14 minutes. 1,012 people died. ${PEOPLE}`,
  storstad: `The Storstad was a coal ship from Norway. In thick fog in 1914 she crashed into the Empress of Ireland, which sank. Her bow was crumpled, but she stayed afloat and steamed on to Quebec. ${PEOPLE}`,
  fitzgerald: `This is the Edmund Fitzgerald, an ore carrier on Lake Superior. She sank in a storm on 10 November 1975, and all 29 of her crew died. ${PEOPLE}`,
  carpathia: `This is the Carpathia, the ship that rescued the Titanic's survivors in 1912. During the First World War, on 17 July 1918, a U-boat's torpedoes sank her off Ireland, and five of her crew died. ${PEOPLE}`,
  britannic: `This is the Britannic in 1916, a hospital ship in the First World War. A mine sank her in 55 minutes, and 30 people died. ${PEOPLE}`,
  concordia: `This is the Costa Concordia, a cruise ship, in January 2012. At night she sailed too close to the island of Giglio, struck rocks and rolled onto her side beside the harbour. Most of the 4,229 people aboard were rescued, but 32 people died. ${PEOPLE} You can walk her top decks and go inside some of her rooms.`,
  poseidon: `The Poseidon is not a real ship. She is a made-up cruise ship from a 2006 film, rolled over by a giant wave on New Year's Eve. Real ships have met waves nearly this big. This game shows what physics says could happen to a ship turned upside down. ${PEOPLE}`,
  triumph: `This is the cruise ship Carnival Triumph in February 2013. A fire in her engine room took away her power; it was put out and nobody was hurt, but with no power her toilets and air conditioning stopped. She drifted for days until tugboats towed her to Mobile, Alabama, and all 4,229 people aboard got home. She sails today as the Carnival Sunrise. ${PEOPLE}`,
  icon: `The Icon of the Seas is a real cruise ship sailing today, one of the biggest ships in the world. She has never sunk: every wreck here is pretend. ${PEOPLE}`,
  legend: `The Legend of the Seas is the Icon's sister, a real cruise ship sailing today. She has never sunk: every wreck here is pretend. ${PEOPLE}`,
  wonder: `The Wonder of the Seas is a real cruise ship sailing today, with real trees in her middle. She has never sunk: every wreck here is pretend. ${PEOPLE}`,
  heritage: `This is the American Heritage, a paddlewheel riverboat, at New Orleans on 13 November 2026. An empty tanker, the Atlantic Asphalt, lost her steering on the Mississippi and struck her side at the wharf, and she rolled over onto her side. Everyone got off onto the wharf or was helped out of the river by the crews of nearby boats, and nobody died. Investigators are still finding out why the steering failed. ${PEOPLE}`,
  asphalt: `The Atlantic Asphalt is a tanker that carries asphalt, the black stuff roads are made of. On 13 November 2026, empty and going up the Mississippi at New Orleans, she lost her steering and struck the riverboat American Heritage at her wharf. The tanker stayed afloat, and nobody died. Investigators are still finding out why the steering failed. ${PEOPLE}`,
  normandie: `This is the Normandie in 1942. A fire broke out aboard her at her pier in New York, and in the night she rolled over in the shallow river. In the fire, one person died and about 285 were hurt. ${PEOPLE} You can walk her open decks.`,
  arizona: `This is the battleship USS Arizona at Pearl Harbor, Hawaii, on 7 December 1941. Planes bombed the ships in the harbour, and a bomb set off her front magazine. 1,177 sailors were lost, and many still rest aboard her: her wreck is a memorial today. ${PEOPLE}`,
  endurance: `This is the Endurance, Ernest Shackleton's wooden ship, in the Weddell Sea near Antarctica in 1915. The pack ice trapped her for months, then crushed her; her crew of 28 camped on the ice and she sank on 21 November. Everyone survived: they sailed small boats to Elephant Island, six of them sailed on to South Georgia for help, and every one of the 28 came home. Her wreck was found in 2022, 3,008 m down. ${PEOPLE}`,
  doria: `This is the Italian liner Andrea Doria in July 1956, on her last night before New York. In fog off Nantucket, the Swedish liner Stockholm crashed into her side. She leaned over but stayed afloat for 11 hours while ships raced to help, and about 1,660 people were rescued; 46 people on the Andrea Doria and 5 on the Stockholm died. The next morning she rolled over and sank. Her wreck lies on its side 75 m down. ${PEOPLE}`,
  elizabeth: `This is the Queen Elizabeth, once the biggest passenger ship in the world. In January 1972, renamed Seawise University, she was being made into a floating school in Hong Kong harbour when fires broke out in several places at once. The fire is thought to have been set on purpose, but no one was ever caught. The water from the fireboats rolled her onto her side the next day. Nobody died. Her burnt wreck was in a James Bond film, The Man with the Golden Gun (1974). ${PEOPLE}`,
  mary: `This is the Queen Mary in December 1942, in the Second World War, carrying 10,389 American troops and 950 crew across the Atlantic to Scotland. In a winter gale about 700 miles from Scotland, a giant wave about 28 m (92 ft) high struck her side. Those aboard reported she leaned about 52 degrees; in this game, worked out from the wave and her shape, she leans about 41. She rolled back upright and reached Scotland safely. Her big rolls gave the writer Paul Gallico the idea for The Poseidon Adventure, and the 1972 film was partly made aboard her: the game's made-up Poseidon nods to it. She never sank: since 1967 she has been a hotel and museum at Long Beach, California. ${PEOPLE}`,
  vasa: `This is the Swedish warship Vasa on Sunday 10 August 1628, setting off on her first voyage from Stockholm harbour in front of crowds who came to watch. She was too tall and too light down low: after about 1,300 m, two gusts of wind on her sails leaned her over until the sea poured in through her open gunports, and she sank within minutes. Most of the people aboard got away; about 30 did not. Before she sailed, 30 men running back and forth across her deck had rocked her so hard that the test was stopped, yet she sailed anyway: a good lesson in listening to your tests. She lay in the Baltic for 333 years, was raised in 1961, and is now the Vasa Museum in Stockholm. In this game her lean is worked out from the wind and her shape. ${PEOPLE}`,
  lexington: `This is the aircraft carrier USS Lexington, "Lady Lex", on 8 May 1942 at the Battle of the Coral Sea, the first battle between aircraft carriers whose ships never saw each other. Planes from Japanese aircraft carriers hit her with two torpedoes and two bombs. Her crew pumped oil across her to bring her level again, and she was landing her planes, but at 12:47 PM fuel vapour leaking from tanks the torpedoes had cracked was set off by a spark, and the fires spread. At 5:07 PM her crew lined up their shoes on the flight deck and climbed down ropes into the warm sea, where the ships around her picked them up; her captain was the last to leave, and his dog Wags was saved too. 216 of the people aboard died, and 2,735 were rescued. That evening the destroyer Phelps sank her with torpedoes. Her wreck was found in 2018 by the research ship Petrel, 3,000 m down, with her planes on the sea floor beside her. ${PEOPLE}`,
  tokio: `The ship that spilled nearly 5 million toy pieces! On 13 February 1997, about 20 miles off Land's End in England, a giant wave tipped the Tokio Express about 60 degrees one way, then 40 degrees back. 62 containers fell into the sea, and one was full of toys: 4,756,940 pieces of Lego, many of them sea toys such as octopuses, flippers and life rafts. She sailed on, and no account tells of anyone hurt. The toys still wash up on beaches in Cornwall, where volunteers collect them with the rest of the plastic. Nobody measured the wave: its height here is worked out backwards from how far she tipped. The toys are drawn as giants so you can see them, the extra waves are made up, and the rubber ducks are from another real spill, in the Pacific in 1992. ${PEOPLE} This game has no link with the makers of the toys or the ship's owners.`,
  felicity: `This is the Felicity Ace, a car carrier: a tall ship like a floating car park, carrying 3,965 new cars from Germany to Rhode Island. On 16 February 2022, off the Azores in the Atlantic, a fire started in her car decks. All 22 crew got away in a lifeboat and were picked up safely: nobody was hurt. She burned and drifted for about a week; electric cars' batteries were suspected of making the fire hard to put out, but nobody has proved what started it. Salvors cooled her with water and began towing her, but on 1 March, in rough seas, she leaned over and sank about 3,000 m down with every car aboard (worth about $400 million). In this game her lean is worked out from her shape and the water; how much water got in is our guess. ${PEOPLE}`,
  winterhaven:
    "This is the $1 Yacht, from a MrBeast video of June 2023. She was a worn-out motor yacht named Winter Haven, bought for one dollar, put in Fantasy Lake, a flooded quarry in North Carolina, and she started to sink right away. The people aboard jumped off, and nobody was hurt. Divers visit her today, 10.7 m (35 ft) down. Nobody has said where the water got in: in this game the crane, the leaks, how long she took, the counters and the jokes are ours. {people} This game has no link with the video or the people who made it.",
  revenge: `This is Blackbeard's ship, the Queen Anne's Revenge. In June 1718 she ran aground on a sandbar at the mouth of what is now Beaufort Inlet, North Carolina, and everyone got off her. Before Blackbeard took her she was a French ship called La Concorde, used to carry kidnapped African people across the ocean to be sold as slaves. That was a terrible wrong, and we remember them. Blackbeard sailed away with the treasure on a smaller ship, so the divers who found her wreck in 1996 found tiny grains of gold, but no chest. The time of day, the broken mast and how her planks opened are our guesses, and nobody knows for certain what his flag looked like: the skull is ours. The cannons here only ever shoot at the sea and at barrels. ${PEOPLE}`,
  icecream: `A silly, made-up ship: a hull of waffle cone, melting on a hot day. The real part: in the Second World War the US Navy had a floating ice cream factory, a barge with no engine that could make about 10 gallons every seven minutes. ${PEOPLE}`,
  arabia: `This is the Arabia, a steamboat on the Missouri River. On 5 September 1856, near Parkville, Missouri, she ran onto a sunken tree and was on the river bed in minutes. All the people aboard, about 150, got safely ashore; sadly, one mule that was tied up below did not. The river later moved half a mile away and left her about 14 m (45 ft) under a Kansas cornfield, where the Hawley family and friends found her in 1987 and dug her up in the winter of 1988. The finds in this game are real ones from her cargo; where they lie, the size of the hole, the two chimneys and her colours are our guesses. ${PEOPLE}`,
  stockholm: `The Stockholm was a Swedish liner. In fog in July 1956 she crashed into the Andrea Doria, which sank the next morning. Her bow was crushed and five of her crew died, but she stayed afloat, took people aboard from the Doria and went back to New York. She got a new bow and sailed for about 70 more years under other names. ${PEOPLE}`,
};

/** Whether a story's lifeboats are lowered (with people in them). */
function lowersBoats(story: WreckId): boolean {
  return getShip(story).scripted.some((e) => e.kind === "boat-lowered");
}

/**
 * What the game will show of people: `cast` is the ship played in `story`
 * (both hers in her own), `isRam` a ship of the game bumping in, `mode` the
 * parents' choice. Null: nobody.
 */
function peopleLine(
  cast: ShipId,
  story: WreckId,
  mode: PeopleMode,
  isRam: boolean
): string | null {
  if (mode === "off") return null;
  const isSplash = showsInWater(mode);
  const isEveryone = mode === "everyone";
  // Where no big ship can get in, small boats fetch them all.
  const by = (line: string) =>
    rescuersFor(cast, story).length > 0
      ? line
      : line.replace(
          "a big ship comes and picks up",
          "small boats come and pick up"
        );
  if (story === "endurance") {
    if (isEveryone) return `${ON_ICE} ${by(FOR_FUN)}`;
    return isSplash ? `${ON_ICE} ${WATER_IF}` : ON_ICE;
  }
  if (
    !showsPeople(cast, story) &&
    story !== "mary" &&
    story !== "tokio" &&
    story !== "vasa"
  ) {
    if (isEveryone) return by(PRETEND);
    return isSplash ? WATER_IF : null;
  }
  if (story === "triumph") return isEveryone ? `${TENTS} ${FOR_FUN}` : TENTS;
  if (story === "olympic") {
    if (cast === "olympic" && !isRam)
      return isEveryone ? `${RAIL} ${FOR_FUN}` : RAIL;
    if (isEveryone) return EVERYONE;
    return isSplash ? WATER_IF : null;
  }
  if (story === "mary" || story === "tokio") {
    if (isEveryone) return cast === story && !isRam ? JUST_FOR_FUN : EVERYONE;
    return isSplash && (cast !== story || isRam) ? WATER_IF : null;
  }
  // (Her one boat is only ever her own.)
  if (story === "felicity") {
    if (cast === "felicity")
      return isEveryone
        ? FELICITY.splash.replace("Small boats pick", "A big ship picks")
        : isSplash
          ? FELICITY.splash
          : FELICITY.boats;
    if (isEveryone) return EVERYONE;
    return isSplash ? WATER : null;
  }
  if (isEveryone)
    return cast === story && lowersBoats(story)
      ? `${EVERYONE} ${NOT_THE_BOATS}`
      : EVERYONE;
  if (lowersBoats(story)) return isSplash ? BOATS_AND_WATER : IN_BOATS;
  return isSplash ? WATER : null;
}

/** `line`'s ship's line for what the game will show (`peopleLine`). */
export function parentLineFor(
  line: ShipId,
  cast: ShipId,
  story: WreckId,
  {
    mode = ASKED_ONLY.includes(cast) ? "off" : "everyone",
    isRam = false,
  }: { mode?: PeopleMode; isRam?: boolean } = {}
): string {
  return FACTS[line].replace(
    PEOPLE,
    peopleLine(cast, story, mode, isRam) ?? WITHOUT_PEOPLE[line] ?? ONLY_SHIP
  );
}

/** For the grown-ups: each ship in her own story (or her default one), as
 *  the game comes. The Versions page shows the Titanic's. */
export const PARENT_LINES = Object.fromEntries(
  SHIP_IDS.map((id) => [id, parentLineFor(id, id, defaultWreckOf(id))])
) as Record<ShipId, string>;

/** The Titanic's line (the 1.0 line). */
export const PARENT_LINE = PARENT_LINES.titanic;
