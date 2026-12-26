import { showsPeople } from "@/lib/shipwreck/people/boatPeople";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";

/** The line of a ship nobody is shown aboard, or with "People" off. */
const ONLY_SHIP = "This game shows only the ship.";
/** The line of a ship whose lifeboats have people in them (1.77). */
const IN_BOATS =
  "This game shows people getting away in her lifeboats, never anyone hurt.";
/** The ships whose own stories show people some other way. */
const OTHER_PEOPLE: Partial<Record<ShipId, string>> = {
  olympic: "This game shows some of her passengers at the rail, all safe.",
  endurance: "This game shows her crew safe on the ice.",
  triumph:
    "This game shows people camping on her decks, all safe, and keeps the yucky parts silly.",
  felicity:
    "This game shows her crew getting away in the lifeboat, never anyone hurt.",
};
/** With "People" off, where that is not just `ONLY_SHIP`. */
const WITHOUT_PEOPLE: Partial<Record<ShipId, string>> = {
  triumph: "This game shows only the ship, and keeps the yucky parts silly.",
  felicity: "This game shows only the ship and the cars.",
};

/** For the grown-ups: shown on the title screen (per ship) and the Versions page. */
export const PARENT_LINES: Record<ShipId, string> = {
  titanic: `Based on the real sinking of the Titanic in 1912. More than 1,500 people died. ${IN_BOATS} You can walk her open decks and some of her rooms.`,
  olympic: `This is the Olympic, the Titanic's older sister, in 1911. The navy cruiser HMS Hawke crashed into her near Southampton; nobody was hurt, and she was mended. ${OTHER_PEOPLE.olympic} You can walk her open decks and some of her rooms.`,
  lusitania: `This is the Lusitania in 1915. A torpedo sank her in 18 minutes during the First World War, and more than 1,190 people died. ${IN_BOATS} You can walk her open decks.`,
  empress:
    "This is the Empress of Ireland in 1914. In fog on the St. Lawrence River in Canada, the coal ship Storstad crashed into her side, and she sank in about 14 minutes. 1,012 people died. This game shows only the ship.",
  storstad:
    "The Storstad was a coal ship from Norway. In thick fog in 1914 she crashed into the Empress of Ireland, which sank. Her bow was crumpled, but she stayed afloat and steamed on to Quebec. This game shows only the ship.",
  fitzgerald:
    "This is the Edmund Fitzgerald, an ore carrier on Lake Superior. She sank in a storm on 10 November 1975, and all 29 of her crew died. This game shows only the ship.",
  carpathia: `This is the Carpathia, the ship that rescued the Titanic's survivors in 1912. During the First World War, on 17 July 1918, a U-boat's torpedoes sank her off Ireland, and five of her crew died. ${IN_BOATS}`,
  britannic: `This is the Britannic in 1916, a hospital ship in the First World War. A mine sank her in 55 minutes, and 30 people died. ${IN_BOATS}`,
  concordia: `This is the Costa Concordia, a cruise ship, in January 2012. At night she sailed too close to the island of Giglio, struck rocks and rolled onto her side beside the harbour. Most of the 4,229 people aboard were rescued, but 32 people died. ${IN_BOATS} You can walk her top decks and go inside some of her rooms.`,
  poseidon:
    "The Poseidon is not a real ship. She is a made-up cruise ship from a 2006 film, rolled over by a giant wave on New Year's Eve. Real ships have met waves nearly this big. This game shows what physics says could happen to a ship turned upside down, and it shows only the ship.",
  triumph: `This is the cruise ship Carnival Triumph in February 2013. A fire in her engine room took away her power; it was put out and nobody was hurt, but with no power her toilets and air conditioning stopped. She drifted for days until tugboats towed her to Mobile, Alabama, and all 4,229 people aboard got home. She sails today as the Carnival Sunrise. ${OTHER_PEOPLE.triumph}`,
  icon: `The Icon of the Seas is a real cruise ship sailing today, one of the biggest ships in the world. She has never sunk: every wreck here is pretend. ${IN_BOATS}`,
  legend: `The Legend of the Seas is the Icon's sister, a real cruise ship sailing today. She has never sunk: every wreck here is pretend. ${IN_BOATS}`,
  wonder: `The Wonder of the Seas is a real cruise ship sailing today, with real trees in her middle. She has never sunk: every wreck here is pretend. ${IN_BOATS}`,
  heritage:
    "This is the American Heritage, a paddlewheel riverboat, at New Orleans on 13 November 2026. An empty tanker, the Atlantic Asphalt, lost her steering on the Mississippi and struck her side at the wharf, and she rolled over onto her side. Everyone got off onto the wharf or was helped out of the river by the crews of nearby boats, and nobody died. Investigators are still finding out why the steering failed. This game shows only the ship.",
  asphalt:
    "The Atlantic Asphalt is a tanker that carries asphalt, the black stuff roads are made of. On 13 November 2026, empty and going up the Mississippi at New Orleans, she lost her steering and struck the riverboat American Heritage at her wharf. The tanker stayed afloat, and nobody died. Investigators are still finding out why the steering failed. This game shows only the ship.",
  normandie:
    "This is the Normandie in 1942. A fire broke out aboard her at her pier in New York, and in the night she rolled over in the shallow river. In the fire, one person died and about 285 were hurt. This game shows only the ship. You can walk her open decks.",
  arizona:
    "This is the battleship USS Arizona at Pearl Harbor, Hawaii, on 7 December 1941. Planes bombed the ships in the harbour, and a bomb set off her front magazine. 1,177 sailors were lost, and many still rest aboard her: her wreck is a memorial today. This game shows only the ship, never people.",
  endurance: `This is the Endurance, Ernest Shackleton's wooden ship, in the Weddell Sea near Antarctica in 1915. The pack ice trapped her for months, then crushed her; her crew of 28 camped on the ice and she sank on 21 November. Everyone survived: they sailed small boats to Elephant Island, six of them sailed on to South Georgia for help, and every one of the 28 came home. Her wreck was found in 2022, 3,008 m down. ${OTHER_PEOPLE.endurance}`,
  doria: `This is the Italian liner Andrea Doria in July 1956, on her last night before New York. In fog off Nantucket, the Swedish liner Stockholm crashed into her side. She leaned over but stayed afloat for 11 hours while ships raced to help, and about 1,660 people were rescued; 46 people on the Andrea Doria and 5 on the Stockholm died. The next morning she rolled over and sank. Her wreck lies on its side 75 m down. ${IN_BOATS}`,
  elizabeth:
    "This is the Queen Elizabeth, once the biggest passenger ship in the world. In January 1972, renamed Seawise University, she was being made into a floating school in Hong Kong harbour when fires broke out in several places at once. The fire is thought to have been set on purpose, but no one was ever caught. The water from the fireboats rolled her onto her side the next day. Nobody died. Her burnt wreck was in a James Bond film, The Man with the Golden Gun (1974). This game shows only the ship.",
  mary: "This is the Queen Mary in December 1942, in the Second World War, carrying 10,389 American troops and 950 crew across the Atlantic to Scotland. In a winter gale about 700 miles from Scotland, a giant wave about 28 m (92 ft) high struck her side. Those aboard reported she leaned about 52 degrees; in this game, worked out from the wave and her shape, she leans about 41. She rolled back upright and reached Scotland safely. Her big rolls gave the writer Paul Gallico the idea for The Poseidon Adventure, and the 1972 film was partly made aboard her: the game's made-up Poseidon nods to it. She never sank: since 1967 she has been a hotel and museum at Long Beach, California. This game shows only the ship.",
  vasa: "This is the Swedish warship Vasa on Sunday 10 August 1628, setting off on her first voyage from Stockholm harbour in front of crowds who came to watch. She was too tall and too light down low: after about 1,300 m, two gusts of wind on her sails leaned her over until the sea poured in through her open gunports, and she sank within minutes. Most of the people aboard got away; about 30 did not. Before she sailed, 30 men running back and forth across her deck had rocked her so hard that the test was stopped, yet she sailed anyway: a good lesson in listening to your tests. She lay in the Baltic for 333 years, was raised in 1961, and is now the Vasa Museum in Stockholm. In this game her lean is worked out from the wind and her shape. This game shows only the ship.",
  lexington:
    'This is the aircraft carrier USS Lexington, "Lady Lex", on 8 May 1942 at the Battle of the Coral Sea, the first battle between aircraft carriers whose ships never saw each other. Planes from Japanese aircraft carriers hit her with two torpedoes and two bombs. Her crew pumped oil across her to bring her level again, and she was landing her planes, but at 12:47 PM fuel vapour leaking from tanks the torpedoes had cracked was set off by a spark, and the fires spread. At 5:07 PM her crew lined up their shoes on the flight deck and climbed down ropes into the warm sea, where the ships around her picked them up; her captain was the last to leave, and his dog Wags was saved too. 216 of the people aboard died, and 2,735 were rescued. That evening the destroyer Phelps sank her with torpedoes. Her wreck was found in 2018 by the research ship Petrel, 3,000 m down, with her planes on the sea floor beside her. This game shows only the ship and the planes, never people.',
  felicity: `This is the Felicity Ace, a car carrier: a tall ship like a floating car park, carrying 3,965 new cars from Germany to Rhode Island. On 16 February 2022, off the Azores in the Atlantic, a fire started in her car decks. All 22 crew got away in a lifeboat and were picked up safely: nobody was hurt. She burned and drifted for about a week; electric cars' batteries were suspected of making the fire hard to put out, but nobody has proved what started it. Salvors cooled her with water and began towing her, but on 1 March, in rough seas, she leaned over and sank about 3,000 m down with every car aboard (worth about $400 million). In this game her lean is worked out from her shape and the water; how much water got in is our guess. ${OTHER_PEOPLE.felicity}`,
  winterhaven:
    "This is the $1 Yacht, from a MrBeast video of June 2023. She was a worn-out motor yacht named Winter Haven, bought for one dollar, put in Fantasy Lake, a flooded quarry in North Carolina, and she started to sink right away. The people aboard jumped off, and nobody was hurt. Divers visit her today, 10.7 m (35 ft) down. Nobody has said where the water got in: in this game the crane, the leaks, how long she took, the counters and the jokes are ours. This game has no link with the video or the people who made it.",
  stockholm:
    "The Stockholm was a Swedish liner. In fog in July 1956 she crashed into the Andrea Doria, which sank the next morning. Her bow was crushed and five of her crew died, but she stayed afloat, took people aboard from the Doria and went back to New York. She got a new bow and sailed for about 70 more years under other names. This game shows only the ship.",
};

/** The Titanic's line (the 1.0 line). */
export const PARENT_LINE = PARENT_LINES.titanic;

/**
 * `line`'s ship's line for what the game will show: `cast` is the ship
 * played in `story` (both hers in her own), `isRam` a ship of the game
 * bumping in, `isOn` the "People" switch.
 */
export function parentLineFor(
  line: ShipId,
  cast: ShipId,
  story: WreckId,
  { isOn = true, isRam = false } = {}
): string {
  // The Olympic's passengers and the Felicity Ace's crew are only ever
  // theirs, and not when a ship that may sink her bumps in.
  const isHersAlone = story === "olympic" || story === "felicity";
  const has =
    isOn &&
    showsPeople(cast, story) &&
    !(isHersAlone && (cast !== story || isRam));
  if (has) return PARENT_LINES[line];
  return PARENT_LINES[line].replace(
    OTHER_PEOPLE[line] ?? IN_BOATS,
    WITHOUT_PEOPLE[line] ?? ONLY_SHIP
  );
}
