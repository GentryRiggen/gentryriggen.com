import { krakenShipOf } from "../kraken/ships";
import type { ShipId } from "../ships/types";
import type { DiveSight, DiveSite } from "./types";

/**
 * The water around each wreck, per story (ruling R4): a Titanic sunk in
 * the Lusitania's story lies in the Lusitania's green Celtic Sea. Sources
 * and the reasoning behind each number are in the spec's "Each wreck"
 * (docs/superpowers/specs/2026-12-05-shipwreck-dive-design.md). Life holds
 * only what a source reports at that wreck, or in that water near it
 * where flagged (R34); estimated visibilities say so.
 */

/** Alvin's way down: 30–40 m a minute [WHOI HOV Alvin FAQ]. */
export const DESCENT_M_PER_MIN = 35;

/**
 * How long the real trip down to `depthM` takes at 35 m a minute,
 * rounded kindly (R10): "less than a minute", "about 3 minutes", "about
 * 40 minutes", "about an hour and a half", "about 2 hours".
 */
export function realTripText(depthM: number): string {
  const d = Number.isFinite(depthM) ? Math.max(0, depthM) : 0;
  const min = d / DESCENT_M_PER_MIN;
  if (min < 0.75) return "less than a minute";
  if (min < 1.5) return "about a minute";
  if (min < 10) return `about ${Math.round(min)} minutes`;
  if (min < 52.5) return `about ${Math.round(min / 5) * 5} minutes`;
  const halfHours = Math.round(min / 30);
  if (halfHours === 2) return "about an hour";
  if (halfHours === 3) return "about an hour and a half";
  return halfHours % 2 === 0
    ? `about ${halfHours / 2} hours`
    : `about ${(halfHours - 1) / 2} and a half hours`;
}

const S = {
  titanicW: "https://en.wikipedia.org/wiki/Wreck_of_the_Titanic",
  natgeo:
    "https://www.nationalgeographic.com/culture/topics/reference/titanic-lost-found/",
  noaaLight: "https://oceanservice.noaa.gov/facts/light_travel.html",
  noaaTitanic:
    "https://oceanexplorer.noaa.gov/gallery/cultural/titanic_collection.html",
  titanicArtifacts: "https://rmstitanicinc.com/titanic-artifacts/",
  whoiDebris:
    "https://www.whoi.edu/ocean-learning-hub/multimedia/1986-images-from-the-debris-field/",
  wildlife:
    "https://www.discoverwildlife.com/animal-facts/marine-animals/titanic-animals",
  alvin:
    "https://www.whoi.edu/what-we-do/explore/underwater-vehicles/hov-alvin/faqs/",
  irishExaminer: "https://www.irishexaminer.com/news/arid-41480002.html",
  advancedDiver:
    "https://advanceddivermagazine.com/articles/lusitania/lusitania.html",
  divernetShock: "https://divernet.com/features/the-shock-of-the-lusitania/",
  liverpool:
    "https://liverpoolmuseums.org.uk/artifact/port-side-propeller-4-bladed-and-cone-wreck-of-rms-lusitania",
  tankedUp: "https://tankedupmagazine.co.uk/archive/issue4/lusitania/index.php",
  dvTenacious: "https://dvtenacious.com/rms-lusitania/",
  numa: "https://numa.net/2022/03/political-posturing-looms-after-lusitania-loss/",
  pbs: "https://www.pbs.org/lostliners/lusitania.html",
  nsf: "https://www.nsf.gov/science-matters/dive-research-worlds-ocean",
  unesco: "https://oceanliteracy.unesco.org/?p=1884",
  britannicW: "https://en.wikipedia.org/wiki/HMHS_Britannic",
  dan: "https://dan.org/alert-diver/article/back-to-britannic/",
  projectBritannic:
    "https://divernet.com/scuba-diving/general-wrecks/project-britannic/",
  britannicTruth:
    "https://divernet.com/scuba-news/wrecks/britannic-wreck-truth/",
  divessi: "https://www.divessi.com/en/blog/diving-the-hmhs-britannic-1517",
  archaeology:
    "https://archaeology.org/news/2025/09/22/artifacts-from-wreck-of-titanics-sister-ship-recovered/",
  hydro:
    "https://www.hydro-international.com/content/article/ghostly-images-of-hmhs-britannic",
  visitGreece:
    "https://www.visitgreece.gr/en/experiences/activities/sport-activities/the-underwater-world-of-kea",
  fitzW: "https://en.wikipedia.org/wiki/SS_Edmund_Fitzgerald",
  yahoo:
    "https://www.yahoo.com/news/articles/divers-tell-decades-ago-visits-090436470.html",
  earthsky:
    "https://earthsky.org/human-world/sinking-of-the-edmund-fitzgerald-never-gives-up-her-dead/",
  fitzExpeditions: "https://ssedmundfitzgerald.org/expeditions",
  wxyz: "https://www.wxyz.com/news/the-story-of-how-crews-worked-to-salvage-and-raise-the-edmund-fitzgeralds-200-pound-bronze-bell",
  uscgReport:
    "https://us-data.org/mi/glm/report/uscg/edmund-fitzgerald-1977/uscg-report-pp48.txt",
  usgs: "https://www.usgs.gov/publications/status-and-trends-lake-superior-fish-community-2019",
  carpathiaW: "https://en.wikipedia.org/wiki/RMS_Carpathia",
  marinelink: "https://www.marinelink.com/news/carpathias-confirmed319704",
  shipwreckWorld: "https://www.shipwreckworld.com/maps/rms-carpathia",
  concordiaW: "https://en.wikipedia.org/wiki/Costa_Concordia_disaster",
  cbs: "https://www.cbsnews.com/news/fears-wrecked-cruise-ship-could-slip-underwater",
  sciAm:
    "https://www.scientificamerican.com/article/crippled-costa-concordia-upright/",
  seagrass:
    "https://www.nationalgeographic.com/adventure/article/1300919-costa-concordia-seagrass-italy-environment",
  maregiglio:
    "https://maregiglio.it/en/lily-island/lily-island-diving-paradise/",
  poseidonFilm:
    "https://en.wikipedia.org/wiki/The_Poseidon_Adventure_(1972_film)",
  poseidonNovel: "https://en.wikipedia.org/wiki/The_Poseidon_Adventure_(novel)",
  olympicW: "https://en.wikipedia.org/wiki/RMS_Olympic",
  olympicScrap:
    "https://www.ncl.ac.uk/mediav8/engineering/files/Highlights-TITANIC-and-OLYMPIC.pdf",
  solentVis: "https://wightspirit.co.uk/",
  normandieW: "https://en.wikipedia.org/wiki/SS_Normandie",
  arizonaW: "https://en.wikipedia.org/wiki/USS_Arizona_(BB-39)",
  arizonaMemorialW: "https://en.wikipedia.org/wiki/USS_Arizona_Memorial",
  heritageW: "https://en.wikipedia.org/wiki/American_Heritage_(ship)",
  heritageCrashW:
    "https://en.wikipedia.org/wiki/2026_New_Orleans_ship_collision",
  heritageCL: "https://cruiseline.com/ship/american-heritage/decks",
  empressW: "https://en.wikipedia.org/wiki/RMS_Empress_of_Ireland",
  empressPBS: "https://www.pbs.org/lostliners/empress.html",
  empressPC:
    "https://www.lieuxpatrimoniaux.ca/en/rep-reg/place-lieu.aspx?id=15164",
  empressSWW: "https://www.shipwreckworld.com/maps/rms-empress-of-ireland",
  lafayetteW: "https://en.wikipedia.org/wiki/USS_Lafayette_(AP-53)",
  iconW: "https://en.wikipedia.org/wiki/Icon_of_the_Seas",
  iconBaird:
    "https://www.bairdmaritime.com/passenger/cruise/vessel-review-icon-of-the-seas-royal-caribbeans-newest-lng-powered-ship-can-house-5600-guests",
  legendRcb:
    "https://www.royalcaribbeanblog.com/2026/07/06/how-legend-of-the-seas-different-icon-and-star-of-the-seas",
  wonderW: "https://en.wikipedia.org/wiki/Wonder_of_the_Seas",
  wonderRcb: "https://royalcaribbeanblog.com/wonder-of-the-seas",
  wonderCin:
    "https://cruiseindustrynews.com/cruise-news/2021/02/sneak-peek-at-aquatheater-on-wonder-of-the-seas/",
  triumphW: "https://en.wikipedia.org/wiki/Carnival_Triumph",
  triumphBma:
    "https://www.bahamasmaritime.com/wp-content/uploads/2020/10/BMA-Investigation-Report-Fire-onboard-the-Carnival-Triumph.pdf",
  triumphCm:
    "https://www.cruisemapper.com/deckplans/Carnival-Sunrise-567/deck27-6253",
  triumphLife:
    "https://houston.culturemap.com/news/travel/02-12-13-inside-the-nightmare-of-the-stranded-cruise-ship-sewage-running-down-walls-water-rationing",
  enduranceW: "https://en.wikipedia.org/wiki/Endurance_(1912_ship)",
  enduranceRmg:
    "https://www.rmg.co.uk/stories/maritime-history/curatorial/what-endurance-shipwreck-discovery-tells-us-about-ships-final",
  enduranceSm:
    "https://www.smithsonianmag.com/smart-news/shackletons-endurance-shipwreck-is-teeming-with-bizarre-ocean-life-180979719/",
  enduranceLs:
    "https://www.livescience.com/endurance-shipwreck-squat-lobster-sea-life",
  enduranceNpr:
    "https://www.npr.org/2022/03/09/1085432575/ernest-shackleton-ship-endurance-found-antarctica",
  doriaW: "https://en.wikipedia.org/wiki/SS_Andrea_Doria",
  doriaNjs:
    "https://njscuba.net/dive-sites/dive-sites-contents/deep-sea-chart/andrea-doria/7/",
  elizabethW: "https://en.wikipedia.org/wiki/RMS_Queen_Elizabeth",
  wrecks1972W: "https://en.wikipedia.org/wiki/List_of_shipwrecks_in_1972",
  maryW: "https://en.wikipedia.org/wiki/RMS_Queen_Mary",
  maryWhn:
    "https://warfarehistorynetwork.com/article/rms-queen-marys-war-service-voyages-to-victory/",
  marySm:
    "https://www.smithsonianmag.com/history/how-a-near-shipwreck-on-a-luxury-ocean-liner-inspired-the-poseidon-adventure-and-a-decade-of-disaster-movies-180987806/",
  vasaW: "https://en.wikipedia.org/wiki/Vasa_(ship)",
  vasaFacts: "https://www.vasamuseet.se/en/explore/short-facts-about-vasa",
  vasaAccident:
    "https://www.vasamuseet.se/en/explore/history-of-the-ship-vasa/the-accident",
  vasaDig:
    "https://www.vasamuseet.se/en/explore/history-of-the-ship-vasa/the-excavation",
  vasaHour:
    "https://www.vasamuseet.se/en/visit/always-at-the-vasa-museum/the-vasa-museum-in-a-hour",
  qarAnchor: "https://qaronline.org/spring-2011-expedition-summary/open",
  qarBell:
    "https://qaronline.org/bronze-bell-recovered-upon-discovery-shipwreck-31cr314-queen-annes-revenge-site/open",
  qarLife:
    "https://qaronline.org/biological-data-files-shipwreck-beaufort-inlet-north-carolina/open",
  qarSite: "https://www.qaronline.org/",
  qarW: "https://en.wikipedia.org/wiki/Queen_Anne%27s_Revenge",
  qarDive: "https://www.scubadiving.com/travel/south/queen-annes-revenge",
  lexW: "https://en.wikipedia.org/wiki/USS_Lexington_(CV-2)",
  lexPr:
    "https://prnewswire.com/news-releases/wreckage-from-the-uss-lexington-cv-2-located-in-the-coral-sea-76-years-after-the-aircraft-carrier-was-sunk-during-world-war-ii-300608295.html",
  lexNg:
    "https://www.nationalgeographic.com/adventure/article/paul-allen-lexington-underwater-discovery-spd",
  arabiaS: "https://www.1856.com/arabia-story",
  arabiaW: "https://en.wikipedia.org/wiki/Arabia_(steamboat)",
  arabiaA: "https://www.1856.com/about-the-museum",
  arabiaM: "https://en.wikipedia.org/wiki/Arabia_Steamboat_Museum",
  arabiaAh: "https://www.americanheritage.com/treasure-ship",
  iceBarge: "https://en.wikipedia.org/wiki/Ice_cream_barge",
  iceCone: "https://en.wikipedia.org/wiki/Ice_cream_cone",
  iceSprinkles: "https://en.wikipedia.org/wiki/Sprinkles",
  iceShake: "https://en.wikipedia.org/wiki/Milkshake",
  felicityW: "https://en.wikipedia.org/wiki/Felicity_Ace",
  felicityMl:
    "https://www.marinelink.com/news/burnt-car-carrier-felicity-ace-sinks-494679",
  lexF4f:
    "https://usnhistory.navylive.dodlive.mil/Recent/Article-View/Article/2686864/newly-discovered-wreck-of-uss-lexington-reveals-rare-f4f-wildcat",
  tokioW: "https://en.wikipedia.org/wiki/Tokio_Express",
  tokioShark:
    "https://www.upi.com/Odd_News/2024/12/30/Lego-Lost-at-Sea-shark/1771735583736/",
  yachtFt: "https://fasttube.cc/en/v/48h57PspBec",
  yachtScb: "https://supercarblondie.com/mrbeasts-sunken-yacht/",
  yachtMap: "https://www.gofantasylake.com/diver-resources",
  yachtHist: "https://www.gofantasylake.com/lake-history",
  nhhc: "https://www.history.navy.mil/research/library/online-reading-room/title-list-alphabetically/c/copy-of-talk-given-by-captain-b-e-manseau-usn-before-the-american-society-of-mechanical-engineers-and-the-society-of-naval-architects-and-marine-engineers.html",
} as const;

/** The sources the finds and sites cite (full URLs). */
export const DIVE_SOURCES = S;

/** The abyss's water (the Titanic's site; the Poseidon's is the same sea). */
const ABYSS = {
  // Open-ocean blue near the top, black below.
  surface: 0x1f5a85,
  deep: 0x020509,
  // Clear abyssal water: the limit is the lamp [spec, "Titanic"].
  visibilityM: 20,
  // "Rarely any significant light beyond 200 m"; none below 1,000 m
  // [NOAA light_travel]. The eye's limit is the first.
  lightGoneM: 200,
} as const;

/**
 * The other things on the real lake's floor, and buoy 9 over the $1 Yacht
 * [MAP: a bus, a VW Jetta and a helicopter, at 7.6 to 10 m]. The map has
 * them farther off and has no drawing of any: where each stands by her,
 * its size and its colours are ours.
 */
const LAKE_SIGHTS: readonly DiveSight[] = [
  {
    id: "buoy-9",
    look: "buoy",
    name: "Buoy 9",
    line: "Look up! On the lake's dive map, number 9 is the yacht's very own buoy.",
    ahead: -4,
    side: -1.5,
    turn: 0,
    long: 1.2,
    wide: 1.2,
    high: 1.2,
    marks: "winterhaven",
  },
  {
    id: "car",
    look: "car",
    name: "The little car",
    line: "The real lake has a little VW car on the bottom. Beep beep! Blub blub.",
    ahead: 1.5,
    side: -6,
    turn: 0.7,
    long: 4.3,
    wide: 1.7,
    high: 1.4,
  },
  {
    id: "bus",
    look: "bus",
    name: "The bus",
    line: "The real lake has a whole bus on the bottom. All aboard? All wet!",
    ahead: -15,
    side: -8,
    turn: 0.2,
    long: 9.6,
    wide: 2.5,
    high: 2.9,
  },
  {
    id: "helicopter",
    look: "helicopter",
    name: "The helicopter",
    line: "The real lake has a helicopter on the bottom. No more flying. Just lots of snoozing.",
    ahead: 20,
    side: -6,
    turn: 2.2,
    long: 8.6,
    wide: 2.2,
    high: 2.9,
  },
];

export const DIVE_SITES: Partial<Record<ShipId, DiveSite>> = {
  // Her own story (the Hawke, 1911) never sinks her, but a What if in it
  // can sink her, or another ship, in the Solent off Cowes (her spec's
  // 20 m). No real wreck: the water and life are the Solent's [wightspirit
  // dive logs: inshore visibility 2–8 m, congers, crabs, pollack].
  olympic: {
    story: "olympic",
    place: "the Solent, off Cowes, England",
    realDepthM: 20,
    water: {
      // Green-brown inshore water, plankton and silt.
      surface: 0x5a7d62,
      deep: 0x26372b,
      // Inshore Solent wrecks: 2–4 m often, 5–8 m in settled weather.
      visibilityM: 4,
      // Shallow and murky: some daylight reaches her 20 m floor.
      lightGoneM: 60,
    },
    // A hull lying since her story's 1911 (only ever in a What if).
    age: 0.9,
    rusticles: false,
    woodGone: true,
    growth: "sparse",
    sediment: 0x6f6a58,
    life: [
      { kind: "small-fish", count: 20, where: "school" },
      { kind: "pollack", count: 6, where: "school" },
      { kind: "crab", count: 3, where: "hull" },
      { kind: "conger", count: 2, where: "hull" },
    ],
    nets: [],
    realTripDown: realTripText(20),
    intro:
      "The Solent off Cowes, England, 20 m down, in murky green water. No ship lies here for real: this is only a What if.",
    sources: [S.solentVis, S.olympicW],
  },

  // Her own story (the fire, 2013) never sinks her: nothing opens her
  // hull. A What if, or another ship's story, can sink her in the Gulf of
  // Mexico north of the Yucatán, where she drifted (her spec's 40 m, a
  // number for the scene, not a place). No real wreck and no source for
  // the life on that floor, so none is drawn (R34). The water is ours:
  // warm, clear open-gulf blue, about 15 m to see (estimated).
  triumph: {
    story: "triumph",
    place: "the Gulf of Mexico, north of Mexico's Yucatán coast",
    realDepthM: 40,
    water: {
      surface: 0x2a86a8,
      deep: 0x0b2a3c,
      visibilityM: 15,
      // Clear and shallow: some daylight reaches her 40 m floor.
      lightGoneM: 120,
    },
    // A hull lying since her story's 2013 (only ever in a What if).
    age: 0.3,
    rusticles: false,
    woodGone: false,
    growth: "sparse",
    // Pale carbonate sand (ours).
    sediment: 0xb8ad8c,
    life: [],
    nets: [],
    realTripDown: realTripText(40),
    intro:
      "The Gulf of Mexico, 40 m down, in warm blue water. No ship lies here for real: this is only a What if.",
    sources: [S.triumphW],
  },

  // The Weddell Sea floor, 3,008 m [WP]: her wreck sits upright [RMG],
  // "in a brilliant state of preservation" [WP], her planking "in good
  // condition" [RMG]. A protected historic
  // site and monument under the Antarctic Treaty [WP], [SM]: look, never
  // touch. Life only as her spec's sources report it (R34): squat lobsters
  // [LS], anemones and sea stars [SM], [LS]. The Endurance spec's R10.
  endurance: {
    story: "endurance",
    place: "the bottom of the Weddell Sea, near Antarctica",
    realDepthM: 3008,
    water: ABYSS,
    // 107 years down, yet her paint and name still show [RMG].
    age: 0.4,
    rusticles: false,
    woodGone: false,
    growth: "sparse",
    sediment: 0x5f5a52,
    life: [
      { kind: "squat-lobster", count: 4, where: "hull" },
      { kind: "anemone", count: 6, where: "hull" },
      { kind: "starfish", count: 3, where: "hull" },
    ],
    nets: [],
    realTripDown: realTripText(3008),
    intro:
      "The bottom of the Weddell Sea, near Antarctica, 3,008 m down, in icy dark water. Her wreck is a protected monument: we only look, and never touch.",
    sources: [S.enduranceW, S.enduranceRmg, S.enduranceSm, S.enduranceLs],
  },

  // The Atlantic off Nantucket, 75 m [WP-AD]: on her starboard side, her
  // upper decks falling in [WP-AD]. Life only as her sources report it
  // (R34): sea anemones on her hull and her teak decks [NJS], fish over
  // her. Trawl nets draped on her boat deck's davits [NJS] and over her
  // hull [WP-AD]. Her spec's R14.
  doria: {
    story: "doria",
    place: "the Atlantic Ocean off Nantucket, near New York",
    realDepthM: 75,
    water: {
      // Cold, dark green Atlantic water (ours: no colour figure found).
      surface: 0x3d6f6a,
      deep: 0x0e1c1e,
      // Often murky, with strong currents [WP-AD]: ours, 3–10 m.
      visibilityM: 6,
      lightGoneM: 100,
      lampScale: 2,
    },
    // 70 years on her side in cold water: her upper decks are falling in
    // [WP-AD]. Her wood (ours) left as the younger wrecks' (under 0.9).
    age: 0.8,
    rusticles: false,
    woodGone: false,
    growth: "anemones",
    sediment: 0x5e5a4e,
    life: [
      { kind: "small-fish", count: 30, where: "school" },
      { kind: "anemone", count: 14, where: "hull" },
    ],
    // On her port (upper) side's davits along the Boat Deck (doria.ts: the
    // boats every 10.6 m from x −56.5, the davits about 12.5 m out, the
    // deck 23.4–23.6 m up) and over her hull aft.
    nets: [
      { x: -14, y: 12.5, z: 25, r: 7 },
      { x: 7, y: 12.5, z: 25, r: 6 },
      { x: -46, y: 12.5, z: 24.5, r: 5 },
    ],
    realTripDown: realTripText(75),
    intro:
      "The Atlantic Ocean off Nantucket, 75 m down, in cold, dark water. She lies on her right side. Divers call her the Mount Everest of diving: be calm and careful here.",
    sources: [S.doriaW, S.doriaNjs],
  },

  // Victoria Harbour, Hong Kong, 15 m (ours: the western anchorage's
  // 12–18 m, the sim's floor). Murky harbour water; as she lay after the
  // fire in 1972, before she was cut up (1974–75) and her remains buried
  // under the container terminal's reclaimed land [WP-QE]. No life drawn.
  elizabeth: {
    story: "elizabeth",
    place: "Victoria Harbour, Hong Kong",
    realDepthM: 15,
    water: {
      // Green-brown harbour water (ours: no colour figure found).
      surface: 0x4a5a40,
      deep: 0x141a12,
      // A busy harbour's murk (ours, 1–4 m: no figure found).
      visibilityM: 3,
      lightGoneM: 12,
      // A brighter lamp so her side reads in the murk (the Normandie's).
      lampScale: 3,
    },
    // Days after the fire: burnt paint and soot, no growth yet.
    age: 0.05,
    rusticles: false,
    woodGone: false,
    growth: "none",
    sediment: 0x4a4434,
    life: [],
    nets: [],
    realTripDown: realTripText(15),
    intro:
      "Victoria Harbour, Hong Kong, only 15 m down, in murky green water. This is how she lay after the fire. Later she was cut up, and land for a container port was built over what was left.",
    sources: [S.elizabethW, S.wrecks1972W],
  },

  // Her own story (the giant wave, 1942) never sinks her: she rolled back
  // upright and sailed on, and today she is a hotel at Long Beach [WP-QM]
  // (the Carnival Triumph's pattern: a What if, or another ship's story,
  // can sink her). The mid North Atlantic of her story, 3,000 m (her
  // spec's seaDepthM, ours): the deep sea's dark water, no life drawn (no
  // source for her spot, R34).
  // Stockholm harbour, 120 m off Beckholmen [VM], 32 m [WP-V], as she
  // lay before 1961: whole, because no shipworms live in the Baltic's
  // brackish water [WP-V]; the 17th-century salvors righted her [WP-V].
  // Murky, dark and cold: "the water was murky … almost impenetrable
  // darkness" (Franzén's divers, [VM]); her colour and visibility ours (a
  // murky harbour's few metres). No life drawn (no source for her spot,
  // R34). Her rig: the model's whole rig, canvas gone; in fact her
  // topmasts were salvaged soon after she sank and only her lower fore and
  // main masts stood when she was found [WP-V] (a follow-up for the model:
  // the dive cannot yet leave out a ship's upper masts).
  vasa: {
    story: "vasa",
    place: "Stockholm harbour, in Sweden",
    realDepthM: 32,
    water: {
      surface: 0x4f6e58,
      deep: 0x15231b,
      visibilityM: 3,
      lightGoneM: 40,
    },
    // 333 years down, yet whole: no shipworms in the Baltic [WP-V].
    age: 0.3,
    rusticles: false,
    woodGone: false,
    // Her wood stayed (no shipworms), but her canvas rotted away: the dive
    // leaves out her sails and flags while her hull and rig stand.
    canvasGone: true,
    growth: "none",
    sediment: 0x4a4638,
    life: [],
    nets: [],
    realTripDown: realTripText(32),
    intro:
      "Stockholm harbour, 32 m down, in cold, murky water that is part salty and part fresh. No shipworms live here to eat wood, so she lay mostly in one piece for 333 years, until she was raised in 1961.",
    sources: [S.vasaW, S.vasaFacts, S.vasaAccident],
  },

  // Beaufort Inlet, North Carolina, about 7 m (23 feet) down, a mile or so
  // off the beach. Murky: divers there see 2 to 10 feet [scubadiving.com];
  // ours is far clearer, so a child can see her whole and find the
  // way (24 m).
  // The fish: "Black Sea Bass, the most common fish on the site", white
  // grunt, spadefish, sheepshead and pinfish (the project's biological data
  // files, [qarLife]). She lies as she did soon after the story, whole:
  // nothing of her hull but some of her bottom is left today, and the intro
  // says so.
  revenge: {
    story: "revenge",
    place: "Beaufort Inlet, in North Carolina",
    realDepthM: 7,
    water: {
      surface: 0x5f9a86,
      deep: 0x1d4a44,
      visibilityM: 24,
      lightGoneM: 40,
    },
    age: 0.15,
    rusticles: false,
    woodGone: false,
    canvasGone: true,
    growth: "none",
    sediment: 0xa89468,
    life: [{ kind: "small-fish", count: 34, where: "school" }],
    nets: [],
    realTripDown: realTripText(7),
    intro:
      "Beaufort Inlet, North Carolina, only 7 m down. This is how she may have looked soon after. Shipworms ate most of her long ago: today divers find cannons and anchors in the sand.",
    sources: [S.qarW, S.qarLife, S.qarDive],
  },

  // The Missouri River near Parkville, in the evening she sank: another
  // ship sunk in her story (she herself is dug up from under a field:
  // `lib/shipwreck/dig/`). The river is about as deep as she was tall
  // below her deck, and thick with mud; the water is drawn far clearer
  // than it is, or there would be nothing to see (ours).
  arabia: {
    story: "arabia",
    place: "the Missouri River, near Parkville",
    realDepthM: 5,
    water: {
      surface: 0x9a7f52,
      deep: 0x4c3a22,
      visibilityM: 18,
      lightGoneM: 30,
    },
    age: 0.05,
    rusticles: false,
    woodGone: false,
    growth: "none",
    sediment: 0x7d6440,
    life: [{ kind: "small-fish", count: 18, where: "school" }],
    nets: [],
    realTripDown: realTripText(5),
    intro:
      "The Missouri River is only 5 m deep here, and so muddy that a real diver could hardly see a hand. We made it a lot clearer.",
    sources: [S.arabiaS, S.arabiaW],
  },

  // Nowhere real: a warm lagoon with white sand (the Ice Cream Ship's, ours).
  icecream: {
    story: "icecream",
    place: "a warm, made-up lagoon",
    realDepthM: 26,
    water: {
      surface: 0x46b8b4,
      deep: 0x146a70,
      visibilityM: 30,
      lightGoneM: 160,
      lampScale: 0.7,
    },
    age: 0,
    rusticles: false,
    woodGone: false,
    growth: "none",
    sediment: 0xd9cba4,
    life: [{ kind: "small-fish", count: 60, where: "school" }],
    nets: [],
    realTripDown: realTripText(26),
    intro:
      "Down to the sand of a warm lagoon. She's made up, and so is this place, but the facts down here are real. The fish are having the best party ever.",
    sources: [S.iceBarge],
  },

  // The Coral Sea, about 3,000 m down, more than 800 km off Queensland
  // [WP] [PR]: found on 4 March 2018 by the Petrel's underwater robot (an
  // ROV) [WP], so the dive is that robot's camera on its cable (`rov`:
  // a look and words only). The deep sea's dark, clear water (the
  // Endurance's `ABYSS`); no life drawn (no source reports any at her
  // spot, R34). Her age: 76 years in deep, cold water, "taken a toll"
  // [NG] (ours).
  lexington: {
    story: "lexington",
    place: "the Coral Sea, off Australia",
    realDepthM: 3000,
    water: ABYSS,
    age: 0.5,
    rusticles: false,
    woodGone: false,
    growth: "sparse",
    sediment: 0x5f5a52,
    life: [],
    nets: [],
    rov: true,
    realTripDown: realTripText(3000),
    intro:
      "The Coral Sea, 3,000 m down, in cold, dark, clear water. No diver can go this deep, so you're the Petrel's underwater robot, on a long cable from the ship far above. In 2018 a robot like this found her.",
    sources: [S.lexW, S.lexPr, S.lexNg],
  },

  // About 220 nautical miles off the Azores, about 3,000 m down [ML]
  // [WP]: nobody has ever visited her wreck, and the site says so (her
  // R11). The deep sea's dark water (`ABYSS`); no life drawn (no source).
  // Her age: sunk in 2022 (ours: nearly new).
  felicity: {
    story: "felicity",
    place: "the Atlantic, off the Azores",
    realDepthM: 3000,
    water: ABYSS,
    age: 0.1,
    rusticles: false,
    woodGone: false,
    growth: "sparse",
    sediment: 0x8a8272,
    life: [],
    nets: [],
    realTripDown: realTripText(3000),
    intro:
      "The Atlantic off the Azores, about 3,000 m down, in cold, dark water. No one has ever seen her wreck, so this is a pretend visit: our guess from what she carried.",
    sources: [S.felicityW, S.felicityMl],
  },

  // Fantasy Lake, a quarry a spring flooded in 1950 [HIST], by buoy 9, 35
  // ft down [MAP]: green fresh water with daylight right to the bottom.
  // How far you can see is ours (the divers' pictures [SCB] show a few
  // metres to all of her). No life drawn: no source reports any at her
  // spot (R34). Her age: sunk in 2023 (ours: a little algae).
  winterhaven: {
    story: "winterhaven",
    place: "Fantasy Lake, an old quarry in North Carolina",
    realDepthM: 10.7,
    // The green of her pictures under water [SCB]; how far you can see is
    // ours (a quarry changes from day to day).
    water: {
      surface: 0x4d8073,
      deep: 0x15332d,
      visibilityM: 20,
      lightGoneM: 90,
      lampScale: 0.75,
    },
    age: 0.05,
    rusticles: false,
    woodGone: false,
    growth: "algae",
    sediment: 0x8f8a6e,
    life: [],
    nets: [],
    sights: LAKE_SIGHTS,
    realTripDown: realTripText(10.7),
    intro:
      "Fantasy Lake, an old quarry, only 10.7 m down, in green water with sunshine all the way to the bottom. The real lake has a bus, a car and a helicopter down here too. We guessed where to park them.",
    sources: [S.yachtMap, S.yachtHist, S.yachtScb],
  },

  // About 20 miles off Land's End, on the shelf (some 90 m there, ours).
  // She sailed on and was scrapped in 2000 [WP]: only ever a What if.
  tokio: {
    story: "tokio",
    place: "the Atlantic, about 20 miles off Land's End",
    realDepthM: 90,
    water: {
      surface: 0x4a8a78,
      deep: 0x173a40,
      visibilityM: 18,
      lightGoneM: 130,
      lampScale: 0.85,
    },
    age: 0.1,
    rusticles: false,
    woodGone: false,
    growth: "sparse",
    sediment: 0x8d8468,
    life: [],
    nets: [],
    realTripDown: realTripText(90),
    intro:
      "The sea off Land's End, about 90 m down. The real Tokio Express never sank, so she isn't here for real. But some of her toys may be!",
    sources: [S.tokioW],
  },

  mary: {
    story: "mary",
    place: "the North Atlantic, about 700 miles from Scotland",
    realDepthM: 3000,
    water: ABYSS,
    // A hull lying since her story's 1942 (only ever in a What if).
    age: 0.6,
    rusticles: false,
    woodGone: false,
    growth: "sparse",
    sediment: 0x6e5c49,
    life: [],
    nets: [],
    realTripDown: realTripText(3000),
    intro:
      "The North Atlantic, about 700 miles from Scotland and 3,000 m down, where no sunlight reaches. No ship lies here for real: the Queen Mary never sank, and today she is a hotel at Long Beach, California. This is only a What if.",
    sources: [S.maryW],
  },

  titanic: {
    story: "titanic",
    place: "the bottom of the North Atlantic, off Newfoundland",
    realDepthM: 3800,
    water: ABYSS,
    // 114 years at 3,800 m: about 650 t of rusticles on the bow [W].
    age: 1,
    rusticles: true,
    // Her wooden wheelhouse is gone; the telemotor stands in the open [NOAA].
    woodGone: true,
    // A few anemones (in `life`), no general growth.
    growth: "sparse",
    sediment: 0x6e5c49,
    // [W; discoverwildlife titanic-animals]: floor and hull, a handful
    // each, no schools. Squat lobsters are commoner on her than nearby.
    life: [
      { kind: "rattail", count: 3, where: "floor" },
      { kind: "squat-lobster", count: 8, where: "hull" },
      { kind: "brittle-star", count: 10, where: "floor" },
      { kind: "sea-cucumber", count: 4, where: "floor" },
      { kind: "anemone", count: 5, where: "hull" },
      { kind: "starfish", count: 3, where: "floor" },
    ],
    nets: [],
    realTripDown: realTripText(3800),
    intro:
      "The bottom of the North Atlantic, 3,800 m down. No sunlight ever gets this deep, and the water is nearly freezing.",
    sources: [S.titanicW, S.natgeo, S.noaaLight, S.wildlife, S.alvin],
  },

  lusitania: {
    story: "lusitania",
    place: "the Celtic Sea, about 18 km off the Old Head of Kinsale, Ireland",
    realDepthM: 93,
    water: {
      // Coastal water is green from plankton [UNESCO ocean literacy].
      surface: 0x4a8a72,
      deep: 0x13241e,
      // 3–8 m reported, "very dark" [irishexaminer; tankedup; numa].
      visibilityM: 5,
      // About 1% of the daylight is left at 100 m [NSF]: a little at 93 m.
      lightGoneM: 130,
      // The 6 m arrival is past her 5 m: a brighter lamp so her plating
      // and rivets read there (ours, R10).
      lampScale: 3,
    },
    // 1915: 111 years in 10–12 °C water; her hull is collapsing.
    age: 0.95,
    rusticles: false,
    woodGone: true,
    // Encrusting growth, unnamed in every source (no named anemones: R34).
    growth: "sparse",
    sediment: 0x7a7462,
    life: [
      // "Small fish of various kinds" over the wreck [numa].
      { kind: "small-fish", count: 40, where: "school" },
      // An octopus by her steam whistle, a crab in a pipe [dvtenacious].
      { kind: "octopus", count: 1, where: "floor" },
      { kind: "crab", count: 1, where: "hull" },
      // Flagged: pollack from an angling-forum recap only.
      { kind: "pollack", count: 6, where: "school" },
    ],
    // Lost fishing nets "festooned" over her forecastle [pbs lostliners,
    // Ballard 1993] and a big pile at her stern [dvtenacious]. Ship frame:
    // her forecastle deck x 72..116.6, top 23.2 m (lusitania.ts
    // superstructure); her counter stern near x −115, deck edge 19.7 m.
    nets: [
      { x: 104, y: 0, z: 23.5, r: 7 },
      { x: 88, y: 3, z: 23.5, r: 6 },
      { x: -114, y: 0, z: 20, r: 7 },
    ],
    realTripDown: realTripText(93),
    intro:
      "The Celtic Sea off Ireland, 93 m down. The water is green and very dark. The Lusitania's wreck here is protected by Ireland.",
    sources: [
      S.irishExaminer,
      S.tankedUp,
      S.dvTenacious,
      S.numa,
      S.pbs,
      S.nsf,
      S.unesco,
    ],
  },

  britannic: {
    story: "britannic",
    place: "the Kea Channel, Greece",
    realDepthM: 120,
    water: {
      // "Muted but clear blue" [dan.org back-to-britannic].
      surface: 0x2f86c0,
      deep: 0x0c2c4a,
      // Her hull seen from about 20 m above [divernet project-britannic].
      visibilityM: 20,
      // Estimate: clear Aegean, a little blue daylight left at 120 m.
      lightGoneM: 220,
    },
    // 1916: 110 years.
    age: 0.95,
    rusticles: false,
    woodGone: true,
    // "Covered in marine life", no species named [divessi].
    growth: "sparse",
    // Clean white sand [W].
    sediment: 0xdcd6c4,
    // No species list found: generic small fish (R34). A no-fishing
    // marine area [visitgreece].
    life: [{ kind: "small-fish", count: 30, where: "school" }],
    nets: [],
    realTripDown: realTripText(120),
    intro:
      "The Kea Channel in Greece, 120 m down, in clear blue water over white sand. The Britannic's wreck here is protected by Greek law.",
    sources: [
      S.britannicW,
      S.dan,
      S.projectBritannic,
      S.divessi,
      S.visitGreece,
    ],
  },

  fitzgerald: {
    story: "fitzgerald",
    place: "Lake Superior, near the entrance to Whitefish Bay",
    realDepthM: 160,
    water: {
      // Cold, clear fresh water.
      surface: 0x3d6f7a,
      deep: 0x020405,
      // Estimate: dark but clear in the lights.
      visibilityM: 15,
      // Black below about 90 m, lamps only [yahoo; earthsky].
      lightGoneM: 90,
    },
    // 1975: 51 years in 1–4 °C fresh water.
    age: 0.4,
    rusticles: false,
    // Fresh water: no shipworms to eat wood.
    woodGone: false,
    // "Nothing's growing on it, or very little" [earthsky].
    growth: "none",
    // Grey clay "moonscape" [yahoo; earthsky].
    sediment: 0x8b8a84,
    life: [
      // Fish "scattered as the sub came in" [yahoo]: a few. She is
      // nearly bare (five living things at most, with the sculpins).
      { kind: "small-fish", count: 3, where: "school" },
      // Flagged: Lake Superior's deep fish [usgs 2019], not reported at
      // the wreck itself.
      { kind: "sculpin", count: 2, where: "floor" },
    ],
    nets: [],
    realTripDown: realTripText(160),
    intro:
      "Lake Superior, 160 m down: cold, still and black. The Edmund Fitzgerald's wreck here is protected by law, a quiet place to remember her crew.",
    sources: [S.fitzW, S.yahoo, S.earthsky, S.usgs],
  },

  carpathia: {
    story: "carpathia",
    place: "the Celtic Sea, about 190 km west of Fastnet, Ireland",
    realDepthM: 157,
    water: {
      surface: 0x356f80,
      deep: 0x0b171c,
      // No figure found: estimate, clearer offshore than the Lusitania's
      // coast.
      visibilityM: 8,
      // Estimate: offshore Celtic Sea, a whisper of daylight at 157 m.
      lightGoneM: 170,
    },
    // 1918: 108 years.
    age: 0.95,
    rusticles: false,
    woodGone: true,
    growth: "sparse",
    sediment: 0x7a7362,
    // None reported: generic small fish (R34).
    life: [{ kind: "small-fish", count: 20, where: "school" }],
    // Flagged, single source: "tons of fishing nets" [shipwreckworld].
    // Ship frame: over her after well deck (x −72..−49, upper deck
    // 15.3 m) and her forward well (x 39..70, 15.6 m) (carpathia.ts).
    nets: [
      { x: -60, y: 0, z: 16, r: 6 },
      { x: 52, y: 0, z: 16.5, r: 6 },
    ],
    realTripDown: realTripText(157),
    intro:
      "The Celtic Sea, far out from Ireland, 157 m down, where the daylight is almost gone.",
    sources: [S.carpathiaW, S.marinelink, S.shipwreckWorld],
  },

  concordia: {
    story: "concordia",
    place: "the rocks off Giglio Island, Tuscany, Italy",
    // In about 20 m of water [W].
    realDepthM: 20,
    water: {
      // Clear blue Tyrrhenian water.
      surface: 0x3fa2c8,
      deep: 0x1d6487,
      // No figure found outside her hull: estimate.
      visibilityM: 20,
      lightGoneM: 200,
    },
    // As she lay 2012–2014 (R6): two years of algae, no rust.
    age: 0.05,
    rusticles: false,
    // Two years under: her wood is still there.
    woodGone: false,
    // Posidonia seagrass with noble pen shells grows on the floor round
    // her [natgeo seagrass] (the Giglio floor's own meadows), not on her
    // hull: two years under, her hull has only a little algae (estimate).
    growth: "seagrass",
    sediment: 0xcfc4a2,
    // Flagged: Giglio's island waters [maregiglio], not reported at the
    // wreck: morays and groupers in the rock cracks.
    life: [
      { kind: "moray", count: 2, where: "floor" },
      { kind: "grouper", count: 3, where: "floor" },
    ],
    nets: [],
    realTripDown: realTripText(20),
    intro:
      "Off Giglio, Italy, in shallow blue water. The real Costa Concordia was lifted and taken away in 2014: this is how she lay before that.",
    sources: [S.concordiaW, S.cbs, S.sciAm, S.seagrass, S.maregiglio],
  },

  // The slip on the north side of Pier 88, West 48th Street, Manhattan,
  // where she lay on her port side from 10 February 1942 until she was
  // righted on 7 August 1943 [WP-L]. Her salvage divers worked in mud, oil
  // and almost no light [NHHC]. The slip's depth is not found: her spec's
  // 14 m (ruling R5, 12–16 m). No life is reported at the wreck (R34):
  // none is drawn.
  normandie: {
    story: "normandie",
    place: "the slip beside Pier 88, on the Hudson River in New York",
    realDepthM: 14,
    water: {
      // Brown-green river water with silt and oil from the fire.
      surface: 0x4f4c34,
      deep: 0x15140c,
      // "Almost no light", mud and oil [NHHC]: no figure found, an
      // estimate (ours, 1–4 m).
      visibilityM: 3,
      // Shallow but thick with silt: the daylight is gone a few metres
      // down (estimate).
      lightGoneM: 10,
      // The 6 m arrival is past her 3 m: a brighter lamp so her side
      // reads there (ours, R10; the Lusitania's 3).
      lampScale: 3,
    },
    // As she lay 1942–1943 (R6): eighteen months in the river, no rust
    // to speak of, a coat of mud and oil.
    age: 0.05,
    rusticles: false,
    woodGone: false,
    growth: "none",
    sediment: 0x4a4031,
    life: [],
    nets: [],
    realTripDown: realTripText(14),
    intro:
      "The Hudson River beside Pier 88, New York, only 14 m down, in dark, muddy water. She was set upright again in 1943 and taken away: this is how she lay before that.",
    sources: [S.normandieW, S.lafayetteW, S.nhhc],
  },

  // The Mississippi at the Thalia Street Wharf, New Orleans, 7.6 m (25 ft
  // [YH], the spec's R16: the Normandie's murky slip is the precedent).
  // No life drawn.
  heritage: {
    story: "heritage",
    place: "the Thalia Street Wharf, on the Mississippi River in New Orleans",
    realDepthM: 7.6,
    water: {
      // Brown river water, thick with silt (R16).
      surface: 0x5a4a32,
      deep: 0x1c150c,
      // The Mississippi's silt: R16's half a metre, at the dive's 1 m
      // floor (`diveWater`).
      visibilityM: 1,
      lightGoneM: 5,
      // A strong lamp to read her side that close (R16).
      lampScale: 3,
    },
    // Days in the river: new paint under a coat of silt.
    age: 0.02,
    rusticles: false,
    woodGone: false,
    growth: "none",
    sediment: 0x5a4a32,
    life: [],
    nets: [],
    realTripDown: realTripText(7.6),
    intro:
      "The Mississippi River beside the Thalia Street Wharf, New Orleans, only 7.6 m down, in brown, muddy water. She lies on her side by the wharf.",
    sources: [S.heritageW, S.heritageCrashW],
  },

  // Pearl Harbor beside Ford Island, about 40 ft (her spec's 13.2 m, R6).
  // Her wreck is a memorial and a war grave: the dive is a pretend visit
  // (the words say so), calm, no life drawn (none reported in the sources
  // read, R34).
  arizona: {
    story: "arizona",
    place: "Pearl Harbor, beside Ford Island, Hawaii",
    realDepthM: 13,
    water: {
      // Green harbour water over silt (ours: no figure found).
      surface: 0x3e6b62,
      deep: 0x15261f,
      // A harbour's murky water (estimate, ours 3–8 m).
      visibilityM: 5,
      lightGoneM: 14,
      lampScale: 2,
    },
    // As she lies today: more than 80 years in warm water.
    age: 0.9,
    rusticles: false,
    woodGone: true,
    growth: "sparse",
    sediment: 0x5d5646,
    life: [],
    nets: [],
    realTripDown: realTripText(13),
    intro:
      "Pearl Harbor, only 13 m down, beside Ford Island. Her wreck is a memorial, and only a few park divers ever visit her: this is a pretend visit, so be calm and kind here.",
    sources: [S.arizonaW, S.arizonaMemorialW],
  },

  // The St. Lawrence off Pointe-au-Père, 40 m [WE] (45 m [PC]): on her
  // starboard side at 65° [PC]; 34 °F, tidal currents up to 5 knots
  // that "can limit visibility" [PBS]; "covered in marine life" [SWW] (no
  // kind named: none drawn, R34). A protected site where divers visit:
  // the words keep it calm and kind.
  empress: {
    story: "empress",
    place: "the St. Lawrence River, off Pointe-au-Père, Canada",
    realDepthM: 40,
    water: {
      // Cold green-grey river water (ours: no colour figure found).
      surface: 0x3a5f5c,
      deep: 0x0f1d1d,
      // Murky with silt and the tide (ours: no figure found, 3–8 m).
      visibilityM: 6,
      lightGoneM: 24,
      lampScale: 1.6,
    },
    // As she lies today: over a hundred years in cold river water, her
    // funnels and upperworks rusted away [SWW], silt inside her [PBS].
    age: 0.9,
    rusticles: false,
    woodGone: true,
    // "Covered in marine life" [SWW]: the kit's anemone growth (ours).
    growth: "anemones",
    sediment: 0x5b574c,
    life: [],
    nets: [],
    realTripDown: realTripText(40),
    intro:
      "The St. Lawrence River, 40 m down. She lies on her right side in cold, dark water. Divers visit her, so be calm and kind here.",
    sources: [S.empressW, S.empressPBS, S.empressPC, S.empressSWW],
  },

  poseidon: {
    story: "poseidon",
    place: "the open sea, in a made-up story",
    // Her spec's seaDepthM: the story gives no depth (R7).
    realDepthM: 4000,
    water: ABYSS,
    // Her story's 1972 (R7).
    age: 0.3,
    rusticles: false,
    woodGone: false,
    growth: "none",
    sediment: 0x6e5c49,
    // Like the deep sea anywhere (the Titanic's floor creatures).
    life: [
      { kind: "rattail", count: 2, where: "floor" },
      { kind: "brittle-star", count: 6, where: "floor" },
      { kind: "sea-cucumber", count: 3, where: "floor" },
    ],
    nets: [],
    realTripDown: realTripText(4000),
    intro:
      "The Poseidon is a made-up ship from a story. This is the deep sea floor, 4,000 m down, where no sunlight ever reaches.",
    sources: [S.poseidonFilm, S.poseidonNovel, S.noaaLight, S.wildlife],
  },
};

/** However big the quarry grows, nobody sees further than this (m, ours). */
const GROWN_LAKE_VISIBILITY_M = 40;

/**
 * The quarry grown for a bigger ship (`quarryFor`, ships/quarry.ts): as
 * many times deeper, with its sunshine and its clear water reaching as
 * many times further, so the whole lake reads the same size round her.
 */
function grownLake(lake: DiveSite, depthM: number): DiveSite {
  const grown = depthM / lake.realDepthM;
  return {
    ...lake,
    realDepthM: depthM,
    water: {
      ...lake.water,
      visibilityM: Math.min(
        GROWN_LAKE_VISIBILITY_M,
        lake.water.visibilityM * grown
      ),
      lightGoneM: lake.water.lightGoneM * grown,
    },
    realTripDown: realTripText(depthM),
    intro: `The quarry lake, grown big enough for a ship: ${Math.round(depthM).toLocaleString("en-US")} m down. The real lake is only ${lake.realDepthM} m deep where the $1 Yacht lies.`,
  };
}

/** Where the kraken left a ship (`lib/shipwreck/kraken/`): dark, deep water
 *  of ours, her own finds. */
function krakenDeep(known: DiveSite, depthM: number, ship: ShipId): DiveSite {
  return {
    ...known,
    place: "the open sea, in our kraken story",
    realDepthM: depthM,
    water: {
      surface: 0x2b6470,
      deep: 0x05161c,
      visibilityM: 17,
      lightGoneM: 90,
    },
    sediment: 0x6f6a58,
    realTripDown: realTripText(depthM),
    intro: `The bottom of the sea, ${Math.round(depthM)} m down, where the kraken dropped her. It's only a story. ${
      ship === known.story
        ? "The real Queen Anne's Revenge lies in shallow water off North Carolina."
        : (krakenShipOf(ship)?.words.real ?? "")
    }`,
  };
}

/**
 * Her story's site, or plain dark water at `depthM` for a story without
 * data (no life, no nets, age 0.5), so a new ship never breaks the dive.
 */
export function siteFor(
  story: ShipId,
  depthM: number,
  ship: ShipId = story
): DiveSite {
  const known = DIVE_SITES[story];
  const d = Number.isFinite(depthM) ? Math.max(0, depthM) : 0;
  if (known && story === "revenge" && d > known.realDepthM * 2)
    return krakenDeep(known, d, ship);
  if (known)
    return story === "winterhaven" && d > known.realDepthM + 0.5
      ? grownLake(known, d)
      : known;
  return {
    story,
    place: "the open sea",
    realDepthM: d,
    water: {
      surface: 0x1f5a85,
      deep: 0x03070c,
      visibilityM: 10,
      lightGoneM: 200,
    },
    age: 0.5,
    rusticles: false,
    woodGone: false,
    growth: "none",
    sediment: 0x6b6458,
    life: [],
    nets: [],
    realTripDown: realTripText(d),
    intro: `The sea floor, ${Math.round(d).toLocaleString("en-US")} m down.`,
    sources: [S.noaaLight],
  };
}
