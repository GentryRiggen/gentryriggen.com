import type { ShipId } from "../ships/types";
import { REVENGE_GUNS } from "../ships/revenge";
import { DIVE_SOURCES as S } from "./sites";
import type { DiveFind } from "./types";

/**
 * The real things on and by each wreck (rulings R4, R32–R33): her own
 * ship's list, placed in her ship frame (metres: x forward from midships,
 * y to port, z up from the keel) and carried by whichever part of her
 * holds that x. Each position's comment says where the number was read.
 * Facts are the sources' (docs/superpowers/specs/2026-12-05-shipwreck-
 * dive-design.md, "Each wreck"), in a 6–8-year-old's words. Nothing
 * raised is placed where it once lay (R33).
 */

const TITANIC: readonly DiveFind[] = [
  {
    id: "anchors",
    name: "Her anchors",
    line: "Two giant anchors hang at the tip of her bow.",
    fact: "She hit the mud so hard that her bow sank in right up to her anchors.",
    // titanicRecipe.ts `anchors`: the port anchor at [122.2, 2.88, 20.01];
    // her side there is 2.86 m out (titanic.ts stations at x 122.2, z 20).
    where: { on: "hull", x: 122.2, y: 3, z: 20 },
    look: "anchor",
    inModel: true,
    source: S.titanicW,
  },
  {
    id: "telemotor",
    name: "The telemotor",
    line: "The bronze stand that held her steering wheel, on her bridge.",
    fact: "The wooden wheel is gone, eaten by sea creatures. Its bronze stand still stands where the wheel was.",
    // places.ts BRIDGE_X 68.6 (the wheelhouse); a little forward of it,
    // on the boat deck: deckZAt("Boat", 70) = 29.31, + 1 m.
    where: { on: "hull", x: 70, y: 0, z: 30.3 },
    look: "wheel",
    source: S.noaaTitanic,
  },
  {
    id: "foremast",
    name: "Her foremast",
    line: "Her front mast, fallen back across the deck in front of her bridge.",
    fact: "The lookouts' crow's nest was up this mast. Its bell was brought up in 1987 and is in a museum.",
    // titanicRecipe.ts masts[0]: x 85.4, its foot at 21.25 on the forward
    // well deck (= titanic.sheerZ(85.4)); 1.25 m up its foot.
    where: { on: "hull", x: 85.4, y: 0, z: 22.5 },
    look: "mast",
    inModel: true,
    source: S.titanicW,
  },
  {
    id: "boilers",
    name: "Her boilers",
    line: "Giant round boilers lying on the sea floor.",
    fact: "Five of her giant boilers lie here, where she broke. They boiled water into steam to drive the ship.",
    // Near the stern part's end of the field [W]: a tenth of the way from
    // the stern part to the bow part (the spec's along ≈ 0.1).
    where: { on: "debris", along: 0.1, side: 0 },
    look: "boiler",
    source: S.titanicW,
  },
  {
    id: "china",
    name: "Plates and cups",
    line: "China from her dining rooms, scattered on the sea floor.",
    fact: "Plates and cups still lie on the sea floor, some of them the right way up.",
    // Mid-field (the spec's along ≈ 0.5), a few metres off the line.
    where: { on: "debris", along: 0.5, side: 6 },
    look: "plate",
    source: S.titanicArtifacts,
  },
  {
    id: "propellers",
    name: "Her propellers",
    line: "Huge bronze propellers at her stern.",
    fact: "Two of her three giant propellers still stick out of the mud. The middle one is buried.",
    // titanicRecipe.ts propellers[2]: the starboard wing hub
    // [−120.9, −6.4, 5.4] (stern part).
    where: { on: "hull", x: -120.9, y: -6.4, z: 5.4 },
    look: "propeller",
    inModel: true,
    source: S.titanicW,
  },
];

/**
 * The Olympic never sank: she sailed 24 years and was broken up at Jarrow
 * and Inverkeithing (1935–37) [olympicW; olympicScrap]. She dives only
 * when a What if or another ship's story sinks her (R8). Her hull is her
 * sister's (olympicRecipe.ts builds on titanicRecipe), so the positions
 * are the Titanic's; every card says she never sank for real.
 */
const OLYMPIC: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "OLYMPIC, in big letters on her bow.",
    fact: "The real Olympic never sank. She sailed for 24 years, and people called her Old Reliable.",
    // Her port name board (titanicRecipe.ts names, reused by
    // olympicRecipe.ts): centred at x 112.5 (6.2 m wide), z sheerZ − 0.78
    // = 21.5; her side there is 5.88 m out, the find just off it.
    where: { on: "hull", x: 112.5, y: 5.95, z: 21.5 },
    look: "name",
    inModel: true,
    // Her 1918 dazzle paints over her names (olympicRecipe.ts: no boards).
    notInLiveries: ["dazzle-1918"],
    source: S.olympicW,
  },
  {
    id: "anchors",
    name: "Her anchors",
    line: "Two giant anchors at the tip of her bow.",
    fact: "She was the Titanic's older sister, built just like her. The real Olympic never sank.",
    // As the Titanic's (titanicRecipe.ts anchors [122.2, 2.88, 20.01]).
    where: { on: "hull", x: 122.2, y: 3, z: 20 },
    look: "anchor",
    inModel: true,
    source: S.olympicW,
  },
  {
    id: "telemotor",
    name: "The telemotor",
    line: "The stand that held her steering wheel, on her bridge.",
    fact: "In 1911 the warship Hawke crashed into her side. No one was hurt, and she was mended and sailed again.",
    // As the Titanic's (places.ts BRIDGE_X 68.6; boat deck + 1 m).
    where: { on: "hull", x: 70, y: 0, z: 30.3 },
    look: "wheel",
    source: S.olympicW,
  },
  {
    id: "propellers",
    name: "Her propellers",
    line: "Huge propellers at her stern.",
    fact: "One of her propeller shafts was broken by the Hawke, and the Titanic's new one was used to mend her.",
    // As the Titanic's (titanicRecipe.ts propellers[2] [−120.9, −6.4, 5.4]).
    where: { on: "hull", x: -120.9, y: -6.4, z: 5.4 },
    look: "propeller",
    inModel: true,
    source: S.olympicW,
  },
  {
    id: "foremast",
    name: "Her foremast",
    line: "Her front mast, with the lookouts' crow's nest.",
    fact: "The real Olympic was taken apart in 1935, so no wreck of her lies anywhere.",
    // As the Titanic's (titanicRecipe.ts masts[0], foot 21.25; +1.25 m).
    where: { on: "hull", x: 85.4, y: 0, z: 22.5 },
    look: "mast",
    inModel: true,
    source: S.olympicScrap,
  },
];

/**
 * The Carnival Triumph never sank: she was mended after the fire and has
 * sailed as the Carnival Sunrise since 2019 [triumphW]. She dives only
 * when a What if or another ship's story sinks her. Positions are in her
 * spec's frame (triumph.ts), on her model's pieces (triumphRecipe.ts);
 * the dive draws a marker at each. Every card says she never sank or is
 * still sailing.
 */
const TRIUMPH: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "CARNIVAL TRIUMPH, high on her bow.",
    fact: "The real Carnival Triumph never sank. In 2019 she got a new name, Carnival Sunrise, and she is still sailing today.",
    // High on her port bow flare (spec: the name's place): x 120, z 15,
    // her side there 9.52 m out (halfBreadthAt(triumph, 120, 15)).
    where: { on: "hull", x: 120, y: 9.6, z: 15 },
    look: "name",
    source: S.triumphW,
  },
  {
    id: "funnel",
    name: "Her funnel",
    line: "Her red, white and blue funnel, shaped like a whale's tail.",
    fact: "The real ship never sank. She was mended after the fire, and she is still sailing today.",
    // Just over the whale tail's fins (triumph.ts funnels[0]: x −40.5,
    // top `TRIUMPH_FUNNEL_TOP_Z`, 65.5 m).
    where: { on: "hull", x: -40.5, y: 0, z: 66 },
    look: "funnel",
    source: S.triumphW,
  },
  {
    id: "slide",
    name: "Her water slide",
    line: "A long twisty slide, from her top deck down to a pool.",
    fact: "Her corkscrew water slide is 214 feet long: as long as two blue whales! The real ship never sank.",
    // Beside the slide's corkscrew (triumphRecipe.ts `TRIUMPH_SLIDE`: its
    // middle x 19.5, 4.3 m round, its head 49.6 m), over her top tier
    // (triumph.ts superstructure[2], deck 14 at 44.8 m) so the sub can
    // come close.
    where: { on: "hull", x: 19.5, y: 5, z: 46.5 },
    look: "hatch",
    source: S.triumphCm,
  },
  {
    id: "propeller",
    name: "A propeller",
    line: "One of her two propellers, under her back end.",
    fact: "Electric motors turn her two propellers. After the fire there was no power to turn them, so she drifted. She never sank.",
    // Her port screw's hub: the Concordia's (concordiaRecipe.ts hub x −123,
    // y 7.2, z 2.95) moved by her LBP over the Concordia's (0.93).
    where: { on: "hull", x: -114.4, y: 6.7, z: 2.75 },
    look: "propeller",
    source: S.triumphBma,
  },
  {
    id: "red-bag",
    name: "A red bag",
    line: "A little red bag, tied shut tight. A bag from the Poop Cruise!",
    fact: "With the toilets broken, people used red bags. Silly, but true! Everyone got home, and the real ship never sank.",
    // By the starboard rail on her stern terraces (deck 9, 33.6 m; her
    // side there about 16.2 m out), where the bags stood in rows (spec).
    // A lump's marker until the dive gets a bag's.
    where: { on: "hull", x: -110, y: -14, z: 34 },
    look: "rock",
    source: S.triumphLife,
  },
];

const LUSITANIA: readonly DiveFind[] = [
  {
    id: "propeller",
    name: "Her last propeller",
    line: "A giant bronze propeller at her stern.",
    fact: "She had four propellers. Three were lifted out in 1982, and one is in a museum in Liverpool. This one is still here.",
    // lusitaniaRecipe.ts propellers[3]: the starboard outer hub
    // [−96.02, −7.4, 4.6], on her lower side (she lies on her starboard).
    where: { on: "hull", x: -96, y: -7.4, z: 4.6 },
    look: "propeller",
    inModel: true,
    source: S.irishExaminer,
  },
  {
    id: "name",
    name: "Her name",
    line: "The shape of the letters of her name, on her bow.",
    fact: "You can still trace the shape of her name on her bow.",
    // lusitaniaRecipe.ts names (bow): x 94.39, z 21.41, on her port
    // (upper) side; her side there is 6.05 m out (lusitania.ts stations).
    where: { on: "hull", x: 94.4, y: 6.1, z: 21.4 },
    look: "name",
    inModel: true,
    source: S.pbs,
  },
  {
    id: "anchor-chain",
    name: "Her anchor chain",
    line: "The chain and winch on the deck at her bow.",
    fact: "Each link of her anchor chain is bigger than your hand. Her anchors were taken away in the 1980s.",
    // On her forecastle deck: lusitania.ts superstructure box x 72..116.64,
    // top 23.21 (deckZAt("B", 104) = 23.61), aft of the hawse pipes
    // (lusitaniaRecipe.ts anchors at x 108.11).
    where: { on: "hull", x: 104, y: 1.5, z: 23.5 },
    look: "chain",
    source: S.advancedDiver,
  },
  {
    id: "whistle",
    name: "Her steam whistle",
    line: "A big three-note steam whistle, half buried in the sand.",
    fact: "An octopus lives by her big whistle.",
    // Just aft of where the bridge was (places.ts L_BRIDGE_X 68.4), on
    // the floor on her lower side: out from her boat deck
    // (deckZAt("Boat", 60) = 24.93) by 5 m to starboard, dropped.
    where: { on: "floor", x: 60, y: -6, z: 30 },
    look: "whistle",
    source: S.dvTenacious,
  },
  {
    id: "boilers",
    name: "Her boilers",
    line: "Her huge boilers, rolled over on the sea floor.",
    fact: "Her boilers rolled over onto their sides.",
    // Amidships (her boiler rooms, lusitania.ts compartments around
    // x 20..60), on the floor beside her open deck side: out from her
    // deck edge (sheerZ ≈ 18.6) to 30 m, dropped.
    where: { on: "floor", x: 40, y: 0, z: 30 },
    look: "boiler",
    source: S.irishExaminer,
  },
  {
    id: "porthole",
    name: "A porthole",
    line: "One of her round brass windows.",
    fact: "Portholes were her round windows. Brass ones still shine in a diver's light.",
    // On her port (upper) side aft of the first funnel's place
    // (lusitania.ts funnels[0].x 51.2): x 45, z 14 between her E and D
    // decks (deckZAt("D", 45) = 16.17); her side there 12.37 m out.
    where: { on: "hull", x: 45, y: 12.45, z: 14 },
    look: "porthole",
    source: S.tankedUp,
  },
];

const BRITANNIC: readonly DiveFind[] = [
  {
    id: "bow",
    name: "Her crumpled bow",
    line: "The front of the ship, bent where it hit the sea floor.",
    fact: "Her nose hit the sea floor first and crumpled like a can.",
    // Near her stem (britannic.ts stations end at x 130.4): x 122, z 15,
    // on her port (upper) side, 2.38 m out there.
    where: { on: "hull", x: 122, y: 2.4, z: 15 },
    look: "bow",
    inModel: true,
    source: S.britannicTruth,
  },
  {
    id: "crows-nest",
    name: "The crow's nest",
    line: "The lookout's little platform, on her fallen mast.",
    fact: "A lookout sat up here. Its bell lay just below it for over 100 years, and was lifted in 2025 for a museum in Greece.",
    // mastWreck.ts foremastFloorSpot: the mast (britannicRecipe.ts
    // masts[0], x 85.4, foot 21.25, nest at z 38.5) lies from her boat
    // deck + 2.5 m (28.19 + 2.5) out across the floor, turned 0.25 rad
    // toward her bow; the nest 17.25 m along it: ship (89.67, 0, 47.40)
    // in her real lie. Standing (any other lie): the nest up the mast.
    where: {
      on: "fallen",
      piece: "foremast",
      x: 89.67,
      z: 47.4,
      standing: { x: 85.4, y: 0, z: 38.5 },
    },
    look: "mast",
    inModel: true,
    source: S.archaeology,
  },
  {
    id: "funnel",
    name: "A fallen funnel",
    line: "One of her giant funnels, lying on the sand.",
    fact: "Her giant funnels fell off and lie on the sand.",
    // funnelWreck.ts funnelFloorSpot(0): from her boat deck + 14 m
    // (28.19 + 14) at x 46, 9 m along the line turned 0.25 rad: ship
    // (43.77, 0, 50.91) in her real lie. Only once the scene has laid it
    // there (fallen.ts); standing on her, it is no find.
    where: { on: "fallen", piece: "funnel-0", x: 43.77, z: 50.91 },
    look: "funnel",
    inModel: true,
    source: S.britannicW,
  },
  {
    id: "propellers",
    name: "Her propellers",
    line: "Three giant propellers at her stern.",
    fact: "Her three propellers are like the Titanic's, because she was built as the Titanic's sister.",
    // britannicRecipe.ts propellers[0]: the centre hub [−130.75, 0, 4.4].
    where: { on: "hull", x: -130.75, y: 0, z: 4.4 },
    look: "propeller",
    inModel: true,
    source: S.divessi,
  },
  {
    id: "telemotor",
    name: "The telemotor",
    line: "The stand on her bridge that held the steering wheel.",
    fact: "This stand held her steering wheel. Divers filmed it in 1998.",
    // places.ts B_BRIDGE_X 68.6; a little forward of it on the boat deck:
    // deckZAt("Boat", 69, britannic) = 29.28, + 1 m.
    where: { on: "hull", x: 70, y: 0, z: 30.3 },
    look: "wheel",
    source: S.britannicW,
  },
  {
    id: "plaque",
    name: "Cousteau's plaque",
    line: "A bronze plaque left on her by the explorers who found her.",
    fact: "A famous ocean explorer, Jacques Cousteau, found her in 1975.",
    // On the way toward her bow, on her port side (which faces up):
    // x 100, z 15, her side 7.96 m out there (britannic.ts stations).
    where: { on: "hull", x: 100, y: 8, z: 15 },
    look: "plaque",
    source: S.divessi,
  },
];

const FITZGERALD: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "Big white letters on her bow.",
    fact: "Her name is painted big on her bow, and you can still read it.",
    // fitzgeraldRecipe.ts names (bow): x 96.9, z 13.41, port side; her
    // side there 7.26 m out (fitzgerald.ts stations).
    where: { on: "hull", x: 96.9, y: 7.3, z: 13.4 },
    look: "name",
    inModel: true,
    source: S.uscgReport,
  },
  {
    id: "bell",
    name: "Her bell",
    line: "A ship's bell on the roof of her wheelhouse.",
    fact: "Her real bell was brought up in 1995 and is in a museum at Whitefish Point. A copy was left here.",
    // fitzgeraldRecipe.ts bells[0].p: [100.8, 0, 22.08], on the
    // pilothouse roof.
    where: { on: "hull", x: 100.8, y: 0, z: 22.08 },
    look: "bell",
    inModel: true,
    source: S.wxyz,
  },
  {
    id: "pilothouse",
    name: "Her wheelhouse windows",
    line: "The windows at the front of the room she was steered from.",
    fact: "The windows of her wheelhouse were still unbroken when divers saw them.",
    // fitzgeraldRecipe.ts PH1 = superstructure[4].toX − 1.8 = 102.2 (its
    // front); deckZAt("Pilothouse", 103) = 18.6, + 1.6 m (window height).
    where: { on: "hull", x: 102.3, y: 0, z: 20.2 },
    look: "window",
    inModel: true,
    source: S.fitzExpeditions,
  },
  {
    id: "taconite",
    name: "Taconite pellets",
    line: "Little round balls of iron ore from her cargo.",
    fact: "She carried iron-ore marbles called taconite. Some spilled onto the lake floor.",
    // Near the stern part [ssedmundfitzgerald.org; yahoo]. Her run lays
    // the parts' origins only 15 m apart with the stern's hull over that
    // line, so 18 m to starboard of it, clear of both halves (11.4 m).
    where: { on: "debris", along: 0.2, side: -18 },
    look: "pellets",
    source: S.fitzExpeditions,
  },
  {
    id: "propeller",
    name: "Her propeller",
    line: "Her one big propeller, pointing up.",
    fact: "Her stern is upside down, so her propeller points up.",
    // fitzgeraldRecipe.ts propellers[0].hub [−106.35, 0, 3.5] (stern part).
    where: { on: "hull", x: -106.35, y: 0, z: 3.5 },
    look: "propeller",
    inModel: true,
    source: S.fitzW,
  },
  {
    id: "hatch-cover",
    name: "A hatch cover",
    line: "A big steel lid, twisted, lying between her halves.",
    fact: "Big lids like this one covered her cargo holds.",
    // Between the halves (the spec's along ≈ 0.3), 18 m to port of the
    // line: clear of her upturned stern (as `taconite`).
    where: { on: "debris", along: 0.3, side: 18 },
    look: "hatch",
    source: S.fitzW,
  },
];

const CARPATHIA: readonly DiveFind[] = [
  {
    id: "propeller",
    name: "Her propeller",
    line: "One of her two propellers, its blade sticking up out of the mud.",
    fact: "She raced through the night to rescue 705 people from the Titanic's lifeboats.",
    // carpathiaRecipe.ts propellers[1]: the starboard hub [−78.7, −3.6,
    // 3.5], radius 2.3: its top blade tip at z 5.8 (her run sinks her
    // stern into the mud to about the hub).
    where: { on: "hull", x: -78.7, y: -3.6, z: 5.8 },
    look: "propeller",
    inModel: true,
    source: S.marinelink,
  },
  {
    id: "rudder",
    name: "Her rudder",
    line: "The big flat blade at her stern that turned the ship.",
    fact: "Her rudder steered her. Divers saw it still at her stern.",
    // Flagged: a single source (shipwreckworld). carpathiaRecipe.ts
    // rudder outline x −82.5..−86.1, z 0.7..8.6: its upper part.
    where: { on: "hull", x: -85, y: 0, z: 7.5 },
    look: "rudder",
    inModel: true,
    source: S.shipwreckWorld,
  },
  {
    id: "winch",
    name: "A cargo winch",
    line: "A machine on her deck that pulled ropes.",
    fact: "Winches lifted cargo in and out of her holds.",
    // The winch at the jigger's heel on her after deck (carpathiaRecipe.ts:
    // a winch box at each mast's heel, x = mast.x ± 1.6, y 0; the jigger
    // at x −66.99, its foot at 15.68): the forward one's x −65.39, just
    // over its top (foot + 0.9), at the foot + 1.25.
    where: { on: "hull", x: -65.4, y: 0, z: 16.93 },
    look: "winch",
    inModel: true,
    source: S.marinelink,
  },
  {
    id: "porthole",
    name: "A porthole",
    line: "One of her round windows.",
    fact: "Many of her round windows are still there.",
    // Her main deck's row amidships: x −20, deckZAt("Main", −20) = 12.53
    // + 0.8 m, on her starboard side (9.83 m out there).
    where: { on: "hull", x: -20, y: -9.85, z: 13.3 },
    look: "porthole",
    source: S.shipwreckWorld,
  },
];

const CONCORDIA: readonly DiveFind[] = [
  {
    id: "rock",
    name: "The rock",
    line: "A piece of rock stuck in a long tear in her side.",
    fact: "A piece of the rock she hit was still stuck in her side. She was lifted and taken away in 2014; this is how she lay before that.",
    // Where her model draws it (concordiaRecipe.ts rock: x frameX(52) =
    // −86, z 4, her port side's half-breadth there 16.65 + 0.6 = 17.25;
    // concordia.ts heel.rock's y 10.7 is inside her). As she lay on her
    // starboard side it was out of the water, so her own dive hides it
    // (lie.ts: out of the water).
    where: { on: "hull", x: -86, y: 17.25, z: 4 },
    look: "rock",
    inModel: true,
    source: S.concordiaW,
  },
  {
    id: "name",
    name: "Her name",
    line: "Her name in giant letters along her side, half in the water.",
    fact: "She was lifted and towed away in 2014. This is how she lay before that.",
    // concordiaRecipe.ts names: the long name on her superstructure, x 60
    // (26 m wide: 47..73), z 29.63, 2 m tall: its lower edge at its
    // after end on her starboard (lower) side, 17.75 m out
    // (concordia.ts stations at x 48).
    where: { on: "hull", x: 49, y: -17.8, z: 28.8 },
    look: "name",
    inModel: true,
    source: S.concordiaW,
  },
  {
    id: "fan-mussel",
    name: "A fan mussel",
    line: "A big shell standing up in the seagrass.",
    fact: "Divers carried about 200 of these big shells to safety before she was moved. She was taken away in 2014.",
    // On the seagrass off her keel side (she lies on her starboard side
    // with her deck toward the shore, so her keel and port bilge face the
    // sea): ship (−20, 32, −6) dropped to the floor, about 24 m down in
    // her real lie (Posidonia grows to about 40 m).
    where: { on: "floor", x: -20, y: 32, z: -6 },
    look: "shell",
    source: S.seagrass,
  },
  {
    id: "ledge",
    name: "The rock ledge",
    line: "The ledge of rock she rested on.",
    fact: "She rested on a ledge. Just past it, the sea floor drops to about 88 m. She was taken away in 2014.",
    // concordia.ts SPURS[1] (earth 1026, 574, top 18 m) is the spur under
    // her starboard bow: ship (95, −25.4, 0.5) in her real lie. Its
    // seaward edge, about 15 m out (the floor about 22 m down there and
    // 31 m at 30 m), is ship (106, −25, −10): dropped to the floor.
    where: { on: "floor", x: 106, y: -25, z: -10 },
    look: "ledge",
    inModel: true,
    source: S.cbs,
  },
];

const POSEIDON: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "Her name on her bow, upside down. She is a made-up ship from a story.",
    fact: "The Poseidon is a made-up ship from a story. In it, a giant wave turned her upside down.",
    // poseidonRecipe.ts names (bow): x 140, z 15.9, port side; her side
    // there 8.3 m out (poseidon.ts stations).
    where: { on: "hull", x: 140, y: 8.4, z: 15.9 },
    look: "name",
    inModel: true,
    source: S.poseidonFilm,
  },
  {
    id: "propellers",
    name: "Her propellers",
    line: "Her two propellers, facing up because she is upside down.",
    fact: "The Poseidon is a made-up ship from a story, but a real liner like her had big propellers just like these.",
    // poseidonRecipe.ts propellers[0]: the port hub [−134, 7.5, 3.1].
    where: { on: "hull", x: -134, y: 7.5, z: 3.1 },
    look: "propeller",
    inModel: true,
    source: S.poseidonFilm,
  },
  {
    id: "rudder",
    name: "Her rudder",
    line: "Her rudder, sticking up above her upturned hull.",
    fact: "The Poseidon is a made-up ship from a story. A rudder is the flat blade that steers a ship.",
    // poseidonRecipe.ts rudder: centre x −138.4, z 4.7, twin at y ±7.5.
    where: { on: "hull", x: -138.4, y: 7.5, z: 4.7 },
    look: "rudder",
    inModel: true,
    source: S.poseidonFilm,
  },
  {
    id: "bell",
    name: "Her bell",
    line: "The kind of bell a liner like her would carry at her bow.",
    fact: "The Poseidon is a made-up ship from a story, so this is the bell a real ship like her would have.",
    // On her forecastle (poseidon.ts: forward of the fwd-lower box's 128,
    // her deck at sheerZ 17.3), 1.5 m off the deck: hanging under her
    // now that she is upside down.
    where: { on: "hull", x: 145, y: 0, z: 18.8 },
    look: "bell",
    source: S.poseidonFilm,
  },
];

/**
 * The Normandie's finds (spec R20) as she lay on her port side in the
 * slip by Pier 88, 1942–1943: her port side is under the river, her
 * starboard side and keel out of it. Her bulbous forefoot and her funnels
 * lay just over the water in her real rest (the sim's: 79° to port, her
 * keel about at the surface), so her own dive hides them (lie.ts: out of
 * the water), as the Concordia's rock; they are placed where they really
 * are, for any rest that puts them under.
 */
const NORMANDIE: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "NORMANDIE in big white letters on her bow, on her side under the river.",
    fact: "She was named after Normandy, a part of France. When the US Navy took her over in 1942, they named her USS Lafayette.",
    // normandieRecipe.ts names (bow): x stem − 30 = 129, z sheerZ(129) −
    // 1.5 = 29.08, port side; her side there 12.02 m out
    // (halfBreadthAt). Painted out in the navy's grey.
    where: { on: "hull", x: 129, y: 12.1, z: 29.1 },
    look: "name",
    inModel: true,
    notInLiveries: ["lafayette-1942"],
    source: S.lafayetteW,
  },
  {
    id: "anchor",
    name: "Her anchor",
    line: "Her big anchor, tucked in at her bow, just under the water.",
    fact: "Her front deck was rounded like a whale's back, so big waves rolled off it. Her anchor chains ran under it.",
    // normandieRecipe.ts anchors: x stem − 11 = 148, z sheerZ(148) − 3.6
    // = 27.96, port side 6.77 m out (halfBreadthAt): in her real rest
    // about 0.3 m under the river.
    where: { on: "hull", x: 148, y: 6.9, z: 28 },
    look: "anchor",
    inModel: true,
    source: S.normandieW,
  },
  {
    id: "propeller",
    name: "A propeller",
    line: "One of her four big propellers, on her port side.",
    fact: "She had four propellers. In 1935 they pushed her across the Atlantic Ocean faster than any ship before her.",
    // normandieRecipe.ts propellers: the port outer hub [AP + 36 =
    // −110.6, 11.6, 3.6].
    where: { on: "hull", x: -110.6, y: 11.6, z: 3.6 },
    look: "propeller",
    inModel: true,
    source: S.normandieW,
  },
  {
    id: "windows",
    name: "Her tall windows",
    line: "A long row of tall windows along her promenade deck.",
    fact: "Behind these windows were her grandest rooms. The fire started in one of them, her Grand Salon, by accident.",
    // normandieRecipe.ts sideRow (promenade deck): Prom(x) + 1.7 = 29.7,
    // edge(x) − 0.3 = 17.65 out at x 30 (the Grand Salon, places.ts).
    where: { on: "hull", x: 30, y: 17.75, z: 29.7 },
    look: "window",
    inModel: true,
    source: S.lafayetteW,
  },
  {
    id: "forefoot",
    name: "Her bulb-shaped bow",
    line: "A round bulge at the bottom of her bow, under her waterline.",
    fact: "Her designer gave her this bulb under her bow and a slim hull, so she slid through the sea with less push.",
    // normandieRecipe.ts bulb: x lbp/2 − 1.6 = 145, z 3.8 (a 4.6 by 1.25
    // by 1.9 m ellipsoid): its port face, low. Just out of the water in
    // her real rest (hidden there).
    where: { on: "hull", x: 146, y: 1.2, z: 2.6 },
    look: "bow",
    source: S.normandieW,
  },
  {
    id: "funnels",
    name: "Her funnels",
    line: "Her three big funnels, lying flat over the river.",
    fact: "Her back funnel was not a real chimney. It let air into the ship and held kennels for passengers' dogs.",
    // spec.funnels[0] (x 52, from the sun deck to 56.1 m): its port side
    // low down (4.4 m out of 4.36 there: raked 8° and narrowing). Over
    // the water in her real rest (hidden there).
    where: { on: "hull", x: 52, y: 4.4, z: 40 },
    look: "funnel",
    inModel: true,
    source: S.normandieW,
  },
];

/**
 * The Arizona's finds (her wreck as it lies today, a memorial: plain
 * facts, nothing of the people lost). Places from arizona.ts (her turrets,
 * masts and compartments); none is drawn by her model, so each has a
 * marker.
 */
const ARIZONA: readonly DiveFind[] = [
  {
    id: "barbette",
    name: "Turret 3's ring",
    line: "The big round base that held her third turret.",
    fact: "Her back turrets and guns were taken off after the attack and used again on land. The round base of turret 3 still pokes out of the water today.",
    where: { on: "hull", x: -44.5, y: 0, z: 14.5 },
    look: "plate",
    source: S.arizonaW,
  },
  {
    id: "mainmast",
    name: "Her back mast",
    line: "The cut-off bottom of her back mast.",
    fact: "The memorial's flagpole is fixed to what is left of this mast, so her flag still flies over her.",
    where: { on: "hull", x: -23.5, y: 0, z: 17 },
    look: "mast",
    source: S.arizonaMemorialW,
  },
  {
    id: "black-tears",
    name: "Drops of oil",
    line: "Little drops of oil rising up from her to the top of the water.",
    fact: "Oil from her still rises to the surface, a few drops at a time. People call them her black tears.",
    where: { on: "hull", x: 0, y: 15.8, z: 13.4 },
    look: "shell",
    source: S.arizonaMemorialW,
  },
  {
    id: "bow",
    name: "Her front",
    line: "The front of her, where the big blast was.",
    fact: "When her front magazine blew up, the front part of the ship fell in. Her front turrets are still there.",
    where: { on: "hull", x: 56, y: 10, z: 9 },
    look: "bow",
    source: S.arizonaW,
  },
  {
    id: "porthole",
    name: "A porthole",
    line: "A round window in her side.",
    fact: "She was built in New York and finished in 1916, and she carried more than a thousand sailors.",
    where: { on: "hull", x: -30, y: 15.8, z: 10.5 },
    look: "porthole",
    source: S.arizonaW,
  },
];

/**
 * The Empress of Ireland's finds (her wreck as it lies today, spec R17:
 * plain facts about the ship, nothing of the people lost). She lies on
 * her starboard side, so each is on her port (upper) side or her stern;
 * none is drawn by her model, so each has a marker. Places from
 * empress.ts (decks, bulkheads, stern); ours.
 */
const EMPRESS: readonly DiveFind[] = [
  {
    id: "chairs",
    name: "Oak chairs",
    line: "Wooden chairs and tables in the silt inside her.",
    fact: "Inside her, oak chairs and tables seem to float in the soft silt the river has left over the years.",
    // Her lower promenade, port side (the deck 17.2 m over the keel).
    where: { on: "hull", x: 18, y: 8.5, z: 18.6 },
    look: "plate",
    source: S.empressPBS,
  },
  {
    id: "light",
    name: "A light",
    line: "A light that once lit one of her rooms.",
    fact: "Some of her lights still hang from the ceilings of her rooms, which are now tipped up steeply.",
    // Her upper promenade, port side.
    where: { on: "hull", x: -12, y: 6.5, z: 21 },
    look: "window",
    source: S.empressPBS,
  },
  {
    id: "porthole",
    name: "A porthole",
    line: "A round brass window in her side.",
    fact: "Divers brought up one of her brass portholes in the 1970s. Some things from her are in a museum by the river.",
    // Her port side between the upper and shelter decks.
    where: { on: "hull", x: 40, y: 9.98, z: 13.6 },
    look: "porthole",
    source: S.empressW,
  },
  {
    id: "propeller",
    name: "Her propeller",
    line: "A big bronze propeller under her back end.",
    fact: "She had two propellers, each with four blades. One is still here under her stern.",
    // Her port screw, under the counter.
    where: { on: "hull", x: -80, y: 4.2, z: 2.6 },
    look: "propeller",
    source: S.empressPC,
  },
  {
    id: "rudder",
    name: "Her rudder",
    line: "The big flat rudder that steered her.",
    fact: "Her rudder is still in its place under her stern, right behind the propellers.",
    where: { on: "hull", x: -85.5, y: 0, z: 4 },
    look: "rudder",
    source: S.empressPC,
  },
  {
    id: "bell",
    name: "Where her bell hung",
    line: "The spot at her front where her bell hung.",
    fact: "Her brass bell was brought up by divers from Canada in 1964.",
    // On her forecastle (its deck about 19 m over the keel there).
    where: { on: "hull", x: 74, y: 0, z: 20.2 },
    look: "bell",
    source: S.empressW,
  },
];

/**
 * The American Heritage's finds (spec R16): parts of her known aboard,
 * no people. She lies on her port side in 7.6 m of river, her starboard
 * side out of the water, so each is on her port half, under it (the
 * paddlewheel's lower port end, the putting green's port edge, the port
 * stack); places from heritage.ts (her decks, stack and transom), ours.
 * Each has a marker (her model's wheel is not one of its propellers, so
 * the paddlewheel's find keeps one too). Ruling (R16): the river's
 * visibility is the dive's 1 m floor (`diveWater`), not the spec's 0.5 m.
 */
const HERITAGE: readonly DiveFind[] = [
  {
    id: "paddlewheel",
    name: "Her paddlewheel",
    line: "The big red wheel at her back end.",
    fact: "She is pushed by a big paddlewheel at her stern, turned by a motor, with two small propellers to help, like the old river steamboats.",
    where: { on: "hull", x: -44.5, y: 3.5, z: 2.5 },
    look: "propeller",
    source: S.heritageW,
  },
  {
    id: "rocking-chair",
    name: "A rocking chair",
    line: "A rocking chair on a balcony on her side.",
    fact: "Almost all her rooms have balconies along her sides, with rocking chairs to sit in and watch the river go by.",
    where: { on: "hull", x: 0, y: 7, z: 7.2 },
    look: "plate",
    source: S.heritageCL,
  },
  {
    id: "putting-green",
    name: "The putting green",
    line: "A little golf green on her top deck.",
    fact: "Her top deck, deck 5, has a putting green for a little golf, a sun deck and a walk all the way round.",
    where: { on: "hull", x: -12, y: 6, z: 18.2 },
    look: "hatch",
    source: S.heritageW,
  },
  {
    id: "stacks",
    name: "Her stacks",
    line: "Her two black stacks, which fold down flat.",
    fact: "Her stacks fold down flat, so she can pass under the low bridges on the rivers she sails.",
    where: { on: "hull", x: 16, y: 3.5, z: 18.3 },
    look: "funnel",
    source: S.heritageW,
  },
];

/**
 * The Icon class's finds (spec RB6). The Icon, the Legend and the Wonder
 * of the Seas are real ships sailing today with no wreck of their own
 * (`noWreck`): they sink only in other ships' stories (Like the …,
 * Surprise!, What if), and these are found whichever wreck sank them.
 * Each is something her model draws (`inModel`), placed on it; the name
 * cards say the real ship is sailing today. Positions from
 * `lib/shipwreck/ships/iconLayout.ts` / `wonderLayout.ts` where the recipe
 * reads them from there, else the recipe (file and value in a comment).
 */

/**
 * The giants' finds hide when buried deep in the floor (`hidesBuried`):
 * upside down, their domes and slides lie tens of metres in the mud.
 */
function buriedHides(finds: DiveFind[]): readonly DiveFind[] {
  return finds.map((f) => ({ ...f, hidesBuried: true }));
}

/** The Icon's (and the Legend's) AquaDome, `iconLayout.ts` ICON_DOME (x
 *  100, radius 27, drum 2 m on deck 13, z 49.7; the dome 13 m high from
 *  0.5 m over the drum, buildShip.ts): a point on its port side halfway
 *  up its curve (45°: 27 cos 45° = 19.1 out, 49.7 + 2.5 + 13 sin 45°). */
const ICON_DOME_SIDE = { on: "hull", x: 100, y: 19.1, z: 61.4 } as const;
/** A pod's propeller: iconRecipe.ts PODS[0], the port pod's hub. */
const ICON_POD = { on: "hull", x: -164, y: 11.5, z: 3.2 } as const;
/** Her name on her port bow: iconRecipe.ts BOW_NAME (x 75, z 20, 104 by
 *  13 m: z 13.5..26.5), on her side there (halfBreadthAt(icon, 75, 17)
 *  23.67). */
const ICON_NAME = { on: "hull", x: 75, y: 23.7, z: 17 } as const;

const ICON: readonly DiveFind[] = buriedHides([
  {
    id: "name",
    name: "Her name",
    line: "ICON OF THE SEAS in big navy letters on her bow.",
    fact: "In the game she sank here, but the real Icon of the Seas is sailing today. She started carrying passengers in January 2024, from Miami.",
    where: ICON_NAME,
    look: "name",
    inModel: true,
    source: S.iconW,
  },
  {
    id: "aquadome",
    name: "The AquaDome",
    line: "The big glass dome on top of her front end.",
    fact: "Under the glass of the AquaDome there is a stage and a pool, where divers jump from high up in shows.",
    where: ICON_DOME_SIDE,
    look: "window",
    inModel: true,
    source: S.iconW,
  },
  {
    id: "slides",
    name: "Her water slides",
    line: "Bright slide tubes coiling round their towers in her water park.",
    fact: "Her water park, Category 6, is the biggest water park at sea. It has six water slides.",
    // iconLayout.ts ICON_SLIDE_TOWERS[0] (c −142, 12): on top of its tube
    // where it starts (iconRecipe.ts slides[0]: the kit's waterSlide, turned
    // 0, from (−138.6, 12, 66.45), r 0.8), over the sim's deck-16 house
    // (its top 66.8) so the sub can come close.
    where: { on: "hull", x: -138.6, y: 12, z: 67.2 },
    look: "hatch",
    inModel: true,
    source: S.iconW,
  },
  {
    id: "pod",
    name: "A pod's propeller",
    line: "One of the three pods under her back end, with its propeller.",
    fact: "Her three pods are propellers that can turn all the way round, so they push her and steer her too.",
    where: ICON_POD,
    look: "propeller",
    inModel: true,
    source: S.iconBaird,
  },
]);

/**
 * The Legend of the Seas: the Icon's sister in steel (legend.ts), her
 * model the Icon's with her own name, slide colours and dome glass, so
 * her finds lie where the Icon's do.
 */
const LEGEND: readonly DiveFind[] = buriedHides([
  {
    id: "name",
    name: "Her name",
    line: "LEGEND OF THE SEAS in big navy letters on her bow.",
    fact: "In the game she sank here, but the real Legend of the Seas is sailing today. She is the Icon's sister, and she started sailing in July 2026.",
    where: ICON_NAME,
    look: "name",
    inModel: true,
    source: S.legendRcb,
  },
  {
    id: "slides",
    name: "Her water slides",
    line: "Her water park's slide tubes, in her own bright colours.",
    fact: "Her water park has the same six slides as her sister the Icon's, but painted in new colours of her own.",
    // iconLayout.ts ICON_SLIDE_TOWERS[2] (c −133, 8, turned half round): on
    // top of its tube where it starts (iconRecipe.ts slides[2], from
    // (−136.4, 8, 66.45), r 0.8), over the sim's deck-16 house.
    where: { on: "hull", x: -136.4, y: 8, z: 67.2 },
    look: "hatch",
    inModel: true,
    source: S.legendRcb,
  },
  {
    id: "aquadome",
    name: "The AquaDome",
    line: "The big glass dome on top of her front end. Hers has new lights that glow in many colours at night.",
    fact: "Under the glass of the AquaDome there is a stage and a pool, where divers jump from high up in shows.",
    where: ICON_DOME_SIDE,
    look: "window",
    inModel: true,
    // Her "Pearl 2.0" multi-colour lights, the Legend's own difference.
    source: S.legendRcb,
  },
  {
    id: "pod",
    name: "A pod's propeller",
    line: "One of the three pods under her back end, with its propeller.",
    fact: "Like her sister the Icon, she has three pods: propellers that turn all the way round, so they push her and steer her too.",
    where: ICON_POD,
    look: "propeller",
    inModel: true,
    source: S.iconW,
  },
]);

/** The Wonder of the Seas (Oasis class): her own model, wonderRecipe.ts. */
const WONDER: readonly DiveFind[] = buriedHides([
  {
    id: "name",
    name: "Her name",
    line: "WONDER OF THE SEAS in big navy letters on her bow.",
    fact: "In the game she sank here, but the real Wonder of the Seas is sailing today. She started carrying passengers in 2022.",
    // wonderRecipe.ts BOW_NAME (x 46, z 17.4, 11.6 m tall), on her port
    // side there (halfBreadthAt(wonder, 46, 17.4) 23.26).
    where: { on: "hull", x: 46, y: 23.3, z: 17.4 },
    look: "name",
    inModel: true,
    source: S.wonderW,
  },
  {
    id: "ultimate-abyss",
    name: "The Ultimate Abyss",
    line: "The top of the long red slide tube that spirals down between her two towers.",
    fact: "The Ultimate Abyss is the tallest slide at sea, about ten decks from top to bottom. You ride it on a mat, with no water.",
    // wonderLayout.ts wonderAbyssPoints(0, …): on top of the port tube at
    // the start of its spiral (x −166 + 3.2, y 4.2, z deck 16 + 1.2 =
    // 64.35, r 0.9). Lower down it runs inside the sim's solid block
    // between her towers (wonder.ts, top deck 16, 63.15), where the sub
    // cannot go.
    where: { on: "hull", x: -162.8, y: 4.2, z: 65.2 },
    look: "hatch",
    inModel: true,
    source: S.wonderRcb,
  },
  {
    id: "aquatheater",
    name: "The diving towers",
    line: "The tall diving towers beside the pool of the AquaTheater, at her back end.",
    fact: "The AquaTheater is an outdoor theatre at her back end. In its shows, divers jump from high towers into its deep pool.",
    // wonderLayout.ts WONDER_DIVE_AT: the 18 m tower to port (x stern +
    // 3.6 = −181.4, y 9.4), its top platform (deck 5, 31.25, + 17.85).
    // Aft of the sim's block from x −182 (wonder.ts), so the sub reaches
    // it from astern.
    where: { on: "hull", x: -181.4, y: 9.4, z: 49.1 },
    look: "hatch",
    inModel: true,
    source: S.wonderW,
  },
  {
    id: "pod",
    name: "A pod's propeller",
    line: "One of the three pods under her back end, with its propeller.",
    fact: "She has three pods. Each turns a propeller more than 5 metres across, and turns all the way round to steer her too.",
    // wonderRecipe.ts PODS[0], the port pod's hub (propeller r 2.7: 5.4
    // m across; 20 ft, 6.1 m, on Wikipedia).
    where: { on: "hull", x: -160, y: 11.5, z: 3.2 },
    look: "propeller",
    inModel: true,
    source: S.wonderW,
  },
]);

/**
 * The Endurance's finds (her wreck as it was filmed in 2022, the spec's
 * R10: look only, a protected monument). Places from endurance.ts and her
 * model (`enduranceRecipe.ts`): her name and star across her counter, her
 * wheel right aft, her anchors at the hawse pipes, her sheer and masts.
 */
const ENDURANCE: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name and star",
    line: "ENDURANCE in gold letters across her stern, with a big star under it.",
    fact: "Her name is still easy to read after more than 100 years under the sea. The star is from her first name, Polaris, the North Star.",
    // Across her counter (endurance.ts `sternX` at 5.1 m: x −21.2), the
    // polestar under it: the model draws both.
    where: { on: "hull", x: -21.3, y: 0, z: 5.1 },
    look: "name",
    inModel: true,
    source: S.enduranceRmg,
  },
  {
    id: "wheel",
    name: "Her wheel",
    line: "The ship's wheel, still standing on her back deck, with a big white sea anemone behind it.",
    fact: "A sea anemone is a soft animal that holds on tight and waves its arms to catch food. This one sits behind the wheel as if it were steering the ship!",
    // Right aft on her deck (enduranceSheerZ(−20.3) 5.89 m), its hub
    // 1.15 m up: the model's wheel (ENDURANCE_WHEEL).
    where: { on: "hull", x: -20.3, y: 0, z: 7.0 },
    look: "wheel",
    inModel: true,
    source: S.enduranceSm,
  },
  {
    id: "anchor",
    name: "Her anchor",
    line: "One of her two anchors, still at her bow.",
    fact: "Both of her anchors are still on her, right where they were when she sank.",
    // Her port anchor at its hawse pipe (the model's: x 20.1, her side
    // 0.77 m out at 5.74 m).
    where: { on: "hull", x: 20.1, y: 0.85, z: 5.74 },
    look: "anchor",
    inModel: true,
    source: S.enduranceNpr,
  },
  {
    id: "porthole",
    name: "A porthole",
    line: "A round window in her wooden side, with a squat lobster scuttling past.",
    fact: "A squat lobster looks like a little lobster, but it is a cousin of the hermit crab. Scientists had never seen one in this sea before.",
    // Low in her starboard side aft, under her cabins (ours:
    // enduranceHB(−14, 4.4) 2.64 m).
    where: { on: "hull", x: -14, y: -2.7, z: 4.4 },
    look: "porthole",
    source: S.enduranceLs,
  },
  {
    id: "foremast",
    name: "Her front mast",
    line: "The broken bottom of her front mast, lying across her deck.",
    fact: "Her masts broke long ago. Now the bottom of the front one lies right across her deck.",
    // Her foremast (ENDURANCE_MASTS_X[0], 10.5) on her deck (5.70 m).
    where: { on: "hull", x: 10.5, y: 0, z: 6.1 },
    look: "mast",
    source: S.enduranceRmg,
  },
  {
    id: "sea-lily",
    name: "A sea lily",
    line: "A bright yellow sea lily growing on her deck.",
    fact: "A sea lily looks like a flower on a stalk, but it is an animal, a cousin of the starfish. It catches tiny bits of food that drift down in the dark.",
    // On her deck amidships, inside her starboard rail (ours: her deck at
    // x 3 is 5.36 m, her side 3.72 m out).
    where: { on: "hull", x: 3, y: -2.2, z: 5.4 },
    look: "lily",
    source: S.enduranceLs,
  },
];

/**
 * The Andrea Doria's finds (her wreck on her starboard side 75 m down, the
 * spec's R14: look only). Places from doria.ts and her model
 * (`doriaRecipe.ts`): her stern at x −109.3, her Upper Deck 17.85 m over
 * the keel at its lowest (x −5) and 19.3 m at her stern, the Promenade
 * Deck 2.75 m over it, the Boat Deck 2.75 m over that; her port (upper)
 * side 13.75 m out amidships.
 */
const DORIA: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "ANDREA DORIA in big letters across her stern, with her home port, GENOVA, under it.",
    fact: "She was named after Andrea Doria, a famous admiral from Genoa, the Italian city she sailed from.",
    // doriaRecipe.ts `names`: the counter board at her stern (x −109.3),
    // its middle 1.6 m under her Upper Deck's edge there (19.31 m).
    where: { on: "hull", x: -109, y: 0, z: 17.7 },
    look: "name",
    inModel: true,
    source: S.doriaW,
  },
  {
    id: "statue",
    name: "The statue's spot",
    line: "The spot in her first-class lounge where a big bronze statue of the admiral stood.",
    fact: "Divers brought the statue up in 1964. They had to cut it off at the ankles to get it free!",
    // Her lounge on the Promenade Deck forward of the funnel (ours: the
    // deck at x 20 is 20.74 m), on the centre line.
    where: { on: "hull", x: 20, y: 0, z: 21.3 },
    look: "plaque",
    source: S.doriaW,
  },
  {
    id: "bell",
    name: "The bell's spot",
    line: "Where her stern bell hung, on her deck at the very back.",
    fact: "Ships ring a bell to tell the time and to warn other ships in fog. Divers brought her stern bell up in the 1980s.",
    // On her Upper Deck aft (19.17 m at x −104), by the ensign staff.
    where: { on: "hull", x: -104, y: 0, z: 20 },
    look: "bell",
    source: S.doriaW,
  },
  {
    id: "china",
    name: "Plates and cups",
    line: "A pile of china from her dining rooms, deep inside her.",
    fact: "Divers have found many of her plates and cups. People treasure them, because the dive to get them is so hard.",
    // Inside her on A Deck amidships (ours: A Deck 12.35 m + the sheer).
    where: { on: "hull", x: 8, y: 0, z: 13.2 },
    look: "plate",
    source: S.doriaW,
  },
  {
    id: "pool",
    name: "A swimming pool",
    line: "One of her outdoor pools, on a deck at her back end.",
    fact: "She had three outdoor pools, one for each class of passenger. Now she lies on her side, so the pool stands on its edge!",
    // doriaRecipe.ts `pools`: the tourist pool on the Upper Deck at x −90
    // (the deck 18.82 m there).
    where: { on: "hull", x: -90, y: 0, z: 19.1 },
    look: "window",
    inModel: true,
    source: S.doriaNjs,
  },
  {
    id: "anemones",
    name: "Sea anemones",
    line: "Soft white sea anemones growing all over the wooden deck of her promenade.",
    fact: "Her decks were made of teak wood. Now sea anemones cover them, waving their arms to catch bits of food.",
    // Her port promenade on the Promenade Deck (20.6 m + the sheer), inside
    // her side (13.75 m out, the glazing 0.6 m in).
    where: { on: "hull", x: -10, y: 12.6, z: 21 },
    look: "lily",
    source: S.doriaNjs,
  },
  {
    id: "nets",
    name: "Fishing nets",
    line: "Old fishing nets caught on the arms that held her lifeboats.",
    fact: "Fishing nets have caught on her over the years. Divers must swim very carefully so they never get tangled.",
    // Her port davits on the Boat Deck (the site's nets: x −14).
    where: { on: "hull", x: -14, y: 12.5, z: 24.6 },
    look: "chain",
    source: S.doriaNjs,
  },
];

/**
 * The Queen Elizabeth's finds as she lay on her right (starboard) side in
 * Victoria Harbour after the fire, before she was cut up: her starboard
 * side is in the water and the mud, her port side out of it, so her finds
 * are on her starboard side (lie.ts hides any a rest leaves out of the
 * water). Look-only: what was later saved from her is told in the facts
 * [WP-QE].
 */
const ELIZABETH: readonly DiveFind[] = [
  {
    id: "anchor",
    name: "Her anchor",
    line: "Her big anchor, tucked in at her bow on her right side.",
    fact: "One of her anchors was saved from the wreck, with big metal letters Q and E from her name. They were put on show in America.",
    // elizabethRecipe.ts anchors: x stem − 11 = 148.2, z sheerZ − 3.6 =
    // 28.05, starboard 6.62 m out (halfBreadthAt).
    where: { on: "hull", x: 148.2, y: -6.7, z: 28 },
    look: "anchor",
    inModel: true,
    source: S.elizabethW,
  },
  {
    id: "propeller",
    name: "A propeller",
    line: "One of her four big propellers, on her right side.",
    fact: "In 1940, in the war, she raced in secret from Scotland to New York with no passengers, to keep her safe from enemy bombs.",
    // elizabethRecipe.ts propellers: the starboard outer hub [AP + 36 =
    // −111, −11.6, 3.6].
    where: { on: "hull", x: -111, y: -11.6, z: 3.6 },
    look: "propeller",
    inModel: true,
    source: S.elizabethW,
  },
  {
    id: "windows",
    name: "Her long windows",
    line: "A row of windows along her lounges, black with soot from the fire.",
    fact: "Her new owner bought her to be a floating university, the Seawise University, sailing round the world with students.",
    // elizabethRecipe.ts sideRow (main deck lounges): Top(x) + 1.7 =
    // 30.3, her side 18 m out amidships (x 6, the main lounge).
    where: { on: "hull", x: 6, y: -17.9, z: 30.3 },
    look: "window",
    inModel: true,
    source: S.elizabethW,
  },
  {
    id: "plaques",
    name: "Fire plaques",
    line: "Brass fire plaques on a wall in her lounges.",
    fact: "Two of her brass fire plaques were saved from the wreck. Now they hang in a boat club in Hong Kong.",
    // In her promenade lounges on the starboard side (ours: x −40, the
    // promenade deck 31.8 m, 2 m inside her side).
    where: { on: "hull", x: -40, y: -16, z: 33 },
    look: "plaque",
    source: S.elizabethW,
  },
  {
    id: "funnels",
    name: "Her funnels",
    line: "Her two big funnels, lying on their sides in the water.",
    fact: "Her designers left out a third funnel, to make more room on her decks for people and things.",
    // spec.funnels[0] (x 34, from the sun deck at 38 m to 59.5 m): its
    // starboard side low down (5.5 m out of the 5.6 m half-width).
    where: { on: "hull", x: 34, y: -5.5, z: 42 },
    look: "funnel",
    inModel: true,
    source: S.elizabethW,
  },
  {
    id: "boilers",
    name: "Her boilers",
    line: "Deep inside her, the big boilers that made steam for her engines.",
    fact: "When she was cut up, her keel, boilers and engines were left on the harbour floor. Land was later built over the place.",
    // In her boiler rooms (ours: x −60, low inside her, on the centre
    // line).
    where: { on: "hull", x: -60, y: 0, z: 8 },
    look: "boiler",
    source: S.elizabethW,
  },
];

/**
 * The Queen Mary never sank: the giant wave of 1942 rolled her far over
 * and she came back upright, and today she is a hotel at Long Beach,
 * California [maryW]. She dives only when a What if or another ship's
 * story sinks her (the Carnival Triumph's pattern). Each find sits on the
 * piece her model draws (maryRecipe.ts), so the dive adds only its glint;
 * every card says she never sank.
 */
const MARY: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "QUEEN MARY, in big letters on her bow.",
    fact: "The real Queen Mary never sank. Since 1967 she has been a hotel and museum at Long Beach, California: you can even sleep aboard her!",
    // maryRecipe.ts names: the port bow board at x 125.65 (stem − 30), z
    // 32.2 (half up the forecastle's strake), her side there 13.0 m out
    // (topHalfBreadth).
    where: { on: "hull", x: 125.7, y: 13.0, z: 32.2 },
    look: "name",
    inModel: true,
    source: S.maryW,
  },
  {
    id: "funnels",
    name: "Her funnels",
    line: "Her three tall funnels, one behind another.",
    fact: "She had three funnels, one more than her sister the Queen Elizabeth. The real ship never sank: you can see them at Long Beach today.",
    // maryRecipe.ts funnels[0]: x 50, from the sun deck (38 m) to 55.2 m,
    // oval, 4.6 m half-width across: its port side, halfway up.
    where: { on: "hull", x: 50, y: 4.6, z: 46.5 },
    look: "funnel",
    inModel: true,
    source: S.maryW,
  },
  {
    id: "propeller",
    name: "A propeller",
    line: "One of her four big propellers, under her back end.",
    fact: "Her four propellers made her fast: she won the Blue Riband for the fastest crossing of the Atlantic in 1936, and again in 1938. She never sank.",
    // maryRecipe.ts propellers[3]: the starboard outer hub (AP + 36 =
    // −111.05, −11.6, 3.6).
    where: { on: "hull", x: -111.05, y: -11.6, z: 3.6 },
    look: "propeller",
    inModel: true,
    source: S.maryW,
  },
  {
    id: "anchor",
    name: "Her anchor",
    line: "Her big anchor, tucked in at her bow.",
    fact: "In the war she carried troops, painted grey all over: sailors called her the Grey Ghost. In July 1943 she carried 16,683 people in one trip. She never sank.",
    // maryRecipe.ts anchors[0]: the port anchor at stem − 11 (x 144.65),
    // 3.6 m under her deck edge (z 28.04), on her side (y 7.10).
    where: { on: "hull", x: 144.65, y: 7.1, z: 28.04 },
    look: "anchor",
    inModel: true,
    source: S.maryWhn,
  },
  {
    id: "crows-nest",
    name: "Her crow's nest",
    line: "A little lookout high on her front mast.",
    fact: "In 1937 the writer Paul Gallico felt her roll hard in a storm. It gave him the idea for The Poseidon Adventure, a story of a ship turned over by a giant wave. The real Queen Mary never sank.",
    // maryRecipe.ts masts[0] (fore, x 104): its crow's nest at z 45.0, 1 m
    // round.
    where: { on: "hull", x: 104, y: 0, z: 45.8 },
    look: "mast",
    inModel: true,
    source: S.marySm,
  },
];

/**
 * The Vasa's finds (her spec's R12), placed in her frame (vasa.ts): her
 * lower gun deck at 5.5 m, her lower gunports' sills 6.0 m up, her upper
 * deck 9.9 m, the lion on her beakhead (vasaRecipe.ts: from x 30.9 at
 * 10.35 m, tilted up). Each checked: 64 bronze guns, more than 50 raised
 * in the 1660s with a diving bell, three left on her gun decks in 1961
 * [WP-V]; the lion 3 m long holding the royal family's arms, the lion a
 * symbol of Sweden's kings ([VM], "in an hour"); sailors' chests stacked
 * toward the bow on both gun decks, with clothes, tools and small coins
 * ([VM], "the excavation"); the lions' faces carved on the insides of the
 * gunport lids, seen only when the lids were open [WP-V]. Her model draws
 * the lion and the lids (`inModel`); the cannon pokes out of a lower
 * gunport and the chest stands on her upper deck forward, where a diver
 * can see it (the real chests were inside, on her gun decks).
 */
const VASA: readonly DiveFind[] = [
  {
    id: "cannon",
    name: "A bronze cannon",
    line: "One of her heavy bronze cannons, at a gunport on her lower gun deck.",
    fact: "In the 1660s divers went down in a diving bell and pulled up more than 50 of her cannons. A few were still aboard when she was raised in 1961.",
    // A lower port on her port side (sill 6.0 m, 0.6 m square), x −6: on
    // her side, so it looks out through the port.
    where: { on: "hull", x: -6, y: 5.7, z: 6.3 },
    look: "cannon",
    source: S.vasaW,
  },
  {
    id: "lion",
    name: "The lion figurehead",
    line: "A carved lion 3 m long, leaping from the very front of the ship.",
    fact: "In its front paws it holds the coat of arms of the king's family. Lions stood for the kings of Sweden.",
    // Her model's lion on the beakhead, forward of her stem head.
    where: { on: "hull", x: 32.5, y: 0, z: 11.3 },
    look: "plaque",
    inModel: true,
    source: S.vasaHour,
  },
  {
    id: "chest",
    name: "A sailor's sea chest",
    line: "A wooden chest, like the ones her sailors kept their things in.",
    fact: "Chests full of sailors' things were stacked near her bow on both gun decks: spare clothes, tools for mending, and lots of small coins.",
    // On her upper deck (9.9 m) forward, by the forecastle.
    where: { on: "hull", x: 15, y: 1.5, z: 10.1 },
    look: "chest",
    source: S.vasaDig,
  },
  {
    id: "gunport-lid",
    name: "A gunport lid",
    line: "The lid of a gunport, swung open, with a carved lion's face on the inside.",
    fact: "The lions were carved on the inside of the lids, so they only showed when the lids swung open for the cannons to fire.",
    // A lower port's lid on her port side, x −2 (her model's lids).
    where: { on: "hull", x: -2, y: 5.9, z: 6.9 },
    look: "window",
    inModel: true,
    source: S.vasaW,
  },
];

/**
 * The Lexington's finds (her spec's R13), placed in her frame
 * (lexington.ts): her stern at x −135.6, her hangar deck 16.4 m up
 * amidships (17.4 m at the stern), her beam 32.1 m. Each checked: the
 * nameplate on her stern, by which the Petrel's robot knew her [WP];
 * seven Devastators, three Dauntlesses and one Wildcat on the floor near
 * her [WP]; the Wildcat F-5 with Felix the Cat holding a bomb and four
 * little flags by its cockpit (its pilot's tally) [NHHC-F4F]; "a gun
 * sticks out from the sunken ship" [NG]; the planes' stars, the white
 * star in a blue circle with a red centre of early 1942 [NHHC-F4F]. Where
 * the planes lie beside her is ours (off her port side: her heading on
 * the floor is not known), each its type's shape (`findShapes.ts`: "plane"
 * the Wildcat, "diveBomber", "torpedoPlane").
 * Look only: nothing is taken from a war grave.
 */
const LEXINGTON: readonly DiveFind[] = [
  {
    id: "nameplate",
    name: "Her nameplate",
    line: "Her name in big steel letters across her stern: LEXINGTON.",
    fact: "In 2018 the Petrel's underwater robot shone its lights on these letters, and that is how the explorers knew for sure they had found her.",
    // Across her stern, under her hangar deck's edge (her stern x −135.6,
    // the deck 17.4 m up there).
    where: { on: "hull", x: -134.8, y: 0, z: 15.4 },
    look: "name",
    // Her model's stern name board (lexingtonRecipe.ts `names`).
    inModel: true,
    source: S.lexW,
  },
  {
    id: "wildcat",
    name: "A Wildcat fighter",
    line: "One of her little fighter planes, sitting on the sand near her.",
    fact: "By its cockpit is a cartoon cat, Felix, holding a bomb, and four little flags: its pilot's score from air battles. The paint still shows after 76 years under the sea.",
    // On the floor off her port quarter (ours).
    where: { on: "floor", x: -70, y: 45 },
    look: "plane",
    source: S.lexF4f,
  },
  {
    id: "devastator",
    name: "A Devastator torpedo plane",
    line: "A torpedo plane from her deck, resting on the sea floor.",
    fact: "Eleven of her planes were found on the sea floor near her: seven Devastators, three Dauntlesses and one Wildcat.",
    // On the floor off her port beam (ours).
    where: { on: "floor", x: 10, y: 55 },
    look: "torpedoPlane",
    source: S.lexW,
  },
  {
    id: "dauntless",
    name: "A Dauntless dive bomber",
    line: "A dive bomber from her deck, lying on the sand.",
    fact: "Dive bombers like this one flew from her deck. Three of them were found down here beside her.",
    // On the floor off her port bow (ours).
    where: { on: "floor", x: 70, y: 50 },
    look: "diveBomber",
    source: S.lexW,
  },
  {
    id: "stars",
    name: "A plane's star",
    line: "A white star in a blue circle, still on a plane's wing.",
    fact: "Her planes wore white stars so other ships could tell they were friends. In early 1942 the star had a red dot in the middle.",
    // Another Devastator, further out off her port beam (ours).
    where: { on: "floor", x: -15, y: 75 },
    look: "torpedoPlane",
    source: S.lexF4f,
  },
  {
    id: "gun",
    name: "One of her guns",
    line: "A gun on her side, still pointing out over the sea floor.",
    fact: "Her guns were still there in 2018, sticking out from the wreck, 3,000 m down.",
    // A 5-inch gallery on her port side forward, at her hangar deck
    // (ours: the 2018 pictures show a gun, not which one).
    where: { on: "hull", x: 80, y: 15.6, z: 17 },
    look: "cannon",
    source: S.lexNg,
  },
];

/**
 * The Felicity Ace's finds (her spec's R11). Nobody has ever visited her
 * wreck, so nothing here is "found": each is a thing she certainly had or
 * carried [WP], worded "she carried", never as seen. Her name and her
 * propeller sit on her hull (felicity.ts); where the cars lie on the
 * floor beside her is our guess.
 */
const FELICITY: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "FELICITY ACE, in big letters on her blue bow.",
    fact: "Felicity means happiness. All 22 of her crew got away safely in a lifeboat before she sank.",
    // Her port bow, over the water (her side 9.9 m out there).
    where: { on: "hull", x: 80, y: 9.9, z: 11.4 },
    look: "name",
    source: S.felicityW,
  },
  {
    id: "propeller",
    name: "Her propeller",
    line: "The one big propeller that pushed her along.",
    fact: "She had one propeller and one huge engine, and cruised at about 41 km/h (26 mph).",
    // felicityRecipe.ts propellers[0]: AP + 4 = −91, 3.6 m up.
    where: { on: "hull", x: -91, y: 0, z: 3.6 },
    look: "propeller",
    inModel: true,
    source: S.felicityW,
  },
  {
    id: "porsche",
    name: "A Porsche",
    line: "She carried 1,117 Porsches. This is our guess of where one might be.",
    fact: "She carried 3,965 new cars, deck after deck of them. Every one went down with her.",
    // On the floor off her port side (ours).
    where: { on: "floor", x: 20, y: 48 },
    look: "plaque",
    source: S.felicityW,
  },
  {
    id: "bentley",
    name: "A Bentley",
    line: "She carried 189 Bentleys, big and shiny. Not so shiny now!",
    fact: "All her cars together were worth about 400 million dollars.",
    // On the floor off her port quarter (ours).
    where: { on: "floor", x: -35, y: 55 },
    look: "plaque",
    source: S.felicityW,
  },
  {
    id: "lamborghini",
    name: "A Lamborghini Aventador Ultimae",
    line: "She carried 15 of these among her 85 Lamborghinis.",
    fact: "The Ultimae was the last kind of Aventador, and each one cost more than 500,000 dollars.",
    // On the floor off her port bow (ours).
    where: { on: "floor", x: 60, y: 52 },
    look: "plaque",
    source: S.felicityW,
  },
];

/**
 * The $1 Yacht's finds (her spec's R11): each seen in the pictures of her
 * [PH] or on the divers' visit [SCB]. Where the small things sit on her
 * flybridge is ours, to the metre (ships/winterhaven.ts).
 */
const WINTERHAVEN: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "WINTER HAVEN, in big dark letters across her back.",
    fact: "She sank back end first, so her name went under before anything else.",
    // Her transom (x −8.5), under her platform, where the model has it.
    where: { on: "hull", x: -8.6, y: 0, z: 1.62 },
    look: "name",
    inModel: true,
    source: S.yachtScb,
  },
  {
    id: "wheel",
    name: "The steering wheel",
    line: "The wheel up on top, where the captain sat.",
    fact: "She was bought for just one dollar. Keeping her had cost 18,000 dollars!",
    // On her flybridge, where the model has it (winterhavenShape.ts).
    where: { on: "hull", x: 1.78, y: 0.6, z: 5.2 },
    look: "wheel",
    inModel: true,
    source: S.yachtFt,
  },
  {
    id: "sink",
    name: "The little sink",
    line: "A tiny oval sink, up on the top deck. Now the tap is always running!",
    fact: "Her top deck had a little bar with a sink in it, for parties in the sunshine.",
    // In her flybridge's bar, where the model has it.
    where: { on: "hull", x: 0.5, y: -1.06, z: 5.02 },
    look: "plate",
    inModel: true,
    source: S.yachtScb,
  },
  {
    id: "camera-mount",
    name: "A camera mount",
    line: "A little holder for a camera, still stuck to her.",
    fact: "Small cameras filmed her as she sank. Divers found their holders still on her.",
    // On the brow over her windscreen, where the model has one.
    where: { on: "hull", x: 3.8, y: 0, z: 4.9 },
    look: "plaque",
    inModel: true,
    source: S.yachtScb,
  },
  {
    id: "windows",
    name: "Her long windows",
    line: "The row of big dark windows along her side.",
    fact: "They were just above the water. When the lake reached them, down she went.",
    // Her port windows, aft of her saloon (her side 2.2 m out there).
    where: { on: "hull", x: -2.5, y: 2.3, z: 1.8 },
    look: "window",
    inModel: true,
    fromItsSide: true,
    source: S.yachtScb,
  },
];

/**
 * The Tokio Express's finds: the toys out of her container, the same ones
 * that wash up on her beach (`lib/shipwreck/toys/beach.ts`; found in either
 * place, they count in both). She never sank, so where they lie by her is
 * ours. Counts [WP]; the shark [UPI].
 */
/** The Ice Cream Ship's: made-up things, real facts. */
const ICECREAM: readonly DiveFind[] = [
  {
    id: "name",
    name: "Her name",
    line: "ICE CREAM, in big white letters on soggy waffle.",
    fact: "The US Navy's real ice cream barges cost about a million dollars each!",
    where: { on: "hull", x: 13.6, y: 4.6, z: 4.7 },
    look: "name",
    inModel: true,
    source: S.iceBarge,
  },
  {
    id: "cone",
    name: "A dropped cone",
    line: "Oh no! Someone must have been very sad.",
    fact: "No one is sure who made the first ice cream cone. But lots of people ate one at a big fair in St. Louis in 1904.",
    where: { on: "floor", x: 12, y: 19 },
    look: "cone",
    source: S.iceCone,
  },
  {
    id: "chocolate-cone",
    name: "A chocolate cone",
    line: "Still crunchy, even down here!",
    fact: "In 1959 an ice cream maker in Italy worked out how to line a cone with chocolate, so the ice cream can't make it soggy.",
    where: { on: "floor", x: -16, y: 21 },
    look: "cone",
    source: S.iceCone,
  },
  {
    id: "spoon",
    name: "A very big spoon",
    line: "Who was going to eat with THIS?",
    fact: "In 1942 the aircraft carrier Lexington was sinking. Before they left, her sailors scooped up the ice cream and carried it off in their helmets!",
    where: { on: "floor", x: 26, y: -16 },
    look: "spoon",
    source: S.iceBarge,
  },
  {
    id: "sprinkles",
    name: "A box of sprinkles",
    line: "The spare ones, for the cannons.",
    fact: "In Britain sprinkles are called hundreds and thousands. In Boston they're jimmies!",
    where: { on: "floor", x: -4, y: -20 },
    look: "chest",
    source: S.iceSprinkles,
  },
];

const TOKIO: readonly DiveFind[] = [
  {
    id: "octopus",
    name: "A toy octopus",
    line: "Eight curly arms and a very round head.",
    fact: "Only 4,200 of them fell in. Beachcombers call an octopus the holy grail: the best find of all!",
    where: { on: "floor", x: 30, y: 34 },
    look: "toyOctopus",
    source: S.tokioW,
  },
  {
    id: "dragon",
    name: "A toy dragon",
    line: "A dragon that has been on a very long swim.",
    fact: "Dragons from the spill have washed up in England, Belgium and Ireland.",
    where: { on: "floor", x: 52, y: 40 },
    look: "toyDragon",
    source: S.tokioW,
  },
  {
    id: "flippers",
    name: "Tiny swimming flippers",
    line: "Just right for a diver as small as your thumb.",
    fact: "418,000 toy flippers fell in. That's a lot of tiny feet!",
    where: { on: "floor", x: 8, y: 44 },
    look: "toyBrick",
    source: S.tokioW,
  },
  {
    id: "scuba-tank",
    name: "A toy scuba tank",
    line: "A little air tank for a little diver.",
    fact: "97,500 toy scuba tanks fell into the sea. No real diver could squeeze one on!",
    where: { on: "floor", x: -14, y: 36 },
    look: "toyBrick",
    source: S.tokioW,
  },
  {
    id: "spear-gun",
    name: "A toy spear gun",
    line: "So small you could lose it in your pocket.",
    fact: "There were 13,000 of these in the same container.",
    where: { on: "floor", x: -34, y: 42 },
    look: "toyBrick",
    source: S.tokioW,
  },
  {
    id: "life-preserver",
    name: "A toy life preserver",
    line: "It's meant to save people from the sea.",
    fact: "26,600 toy life preservers fell in. For once, they were the ones that needed rescuing!",
    where: { on: "floor", x: 74, y: 36 },
    look: "toyBrick",
    source: S.tokioW,
  },
  {
    id: "sea-grass",
    name: "Toy sea grass",
    line: "Is it seaweed? Look closer. It's a toy!",
    fact: "Toy sea grass fell in too. It hides in the real seaweed, so beachcombers look very closely.",
    where: { on: "floor", x: -55, y: 34 },
    look: "toyBrick",
    source: S.tokioW,
  },
  {
    id: "shark",
    name: "A toy shark",
    line: "It got caught by a fisherman, like a real one!",
    fact: "A fisherman pulled a toy shark up in his net off Cornwall in 2024. That was 27 years after the spill!",
    where: { on: "floor", x: 92, y: 44 },
    look: "toyBrick",
    source: S.tokioShark,
  },
];

/**
 * The Queen Anne's Revenge's finds, placed in her frame (revenge.ts): her
 * gun deck 4.7 m up, her bow's anchors under the catheads. All of these were
 * brought up (the anchor in 2011, the bell in 1996): here they lie as they
 * may have soon after she sank, as the site's intro says. Each checked: 30
 * cannons found and 24 raised, the book's scraps in a cannon and the grains
 * of gold ([QAR], qaronline.org, 2017-12-01 and 2018-08-15); the anchor,
 * more than 11 feet from ring to crown, the spare from her hold (the
 * project's spring 2011 summary, Archaeology.org); the bell, "IHS MARIA,
 * ANO DE 1705" (the project's research bulletin).
 */
const REVENGE: readonly DiveFind[] = [
  {
    id: "cannon",
    name: "A cannon",
    line: "One of her iron cannons, still poking out of its gunport.",
    fact: "Divers have found 30 of her cannons in the sand. Some were still loaded!",
    where: { on: "hull", x: REVENGE_GUNS[4].x, y: 4.6, z: REVENGE_GUNS[4].z },
    look: "cannon",
    inModel: true,
    source: S.qarSite,
  },
  {
    id: "book",
    name: "Scraps of a book",
    line: "Tiny bits of paper, stuffed inside a cannon.",
    fact: "Divers found 16 little scraps of a book about sailing round the world. Maybe the pirates liked a good adventure story!",
    where: { on: "hull", x: REVENGE_GUNS[7].x, y: 4.6, z: REVENGE_GUNS[7].z },
    look: "cannon",
    inModel: true,
    source: S.qarSite,
  },
  {
    id: "anchor",
    name: "Her giant anchor",
    line: "A big iron anchor, stuck in the sand.",
    fact: "Divers lifted one of her anchors in 2011. It is more than 3 m long, taller than a basketball hoop!",
    where: { on: "floor", x: 11, y: 8 },
    look: "anchor",
    source: S.qarAnchor,
  },
  {
    id: "bell",
    name: "A bronze bell",
    line: "A small bronze bell with writing on it.",
    fact: 'It says "IHS MARIA" and "1705". It is one of the first things divers brought up, in 1996.',
    where: { on: "floor", x: 3, y: -7 },
    look: "bell",
    source: S.qarBell,
  },
  {
    id: "gold",
    name: "Real gold dust",
    line: "Tiny grains of gold, mixed into the sand.",
    fact: "This is the real treasure divers found: grains so small they had to search the sand for them. Blackbeard took the rest with him.",
    where: { on: "floor", x: -9, y: -6.5 },
    look: "gold",
    source: S.qarSite,
  },
  {
    id: "plate",
    name: "A pewter plate",
    line: "A dinner plate made of grey metal.",
    fact: "Pirates ate their dinner off plates like this. Divers have found lots of things from everyday life aboard her.",
    where: { on: "floor", x: -4, y: 7.5 },
    look: "plate",
    source: S.qarW,
  },
];

/**
 * Our pretend treasure: not a find. No chest was ever found (Blackbeard
 * took the treasure with him), but a child looks for one, so the game hides
 * its own and says it is made up. Never counted, never saved, no sticker.
 */
export const TREASURE_ID = "pretend-treasure";
const REVENGE_TREASURE: DiveFind = {
  id: TREASURE_ID,
  name: "Our pretend treasure",
  line: "Gold! Jewels! We made this chest up, just for fun.",
  fact: "Nobody has ever found a treasure chest here. Blackbeard sailed away with the real treasure, so divers only found tiny grains of gold.",
  where: { on: "floor", x: -15.5, y: 5.5 },
  look: "treasure",
  source: S.qarSite,
};

/** Her ship's pretend treasure, kept apart from her finds (null: none). */
export function treasureFor(ship: ShipId): DiveFind | null {
  return ship === "revenge" ? REVENGE_TREASURE : null;
}

/**
 * The steamboat Arabia's: her cargo, as dug up in 1988 and 1989 and shown
 * in Kansas City. In her own story she is under a field, so these are found
 * at her dig (`lib/shipwreck/dig/`); `where` is for the seas she is only
 * taken to.
 */
const ARABIA: readonly DiveFind[] = [
  {
    id: "shoe",
    name: "A rubber shoe",
    line: "Shiny, stretchy, and only a bit muddy.",
    fact: 'This was the very first thing the real diggers found. "Look, a shoe!" they shouted. It says Goodyear, 1849.',
    where: { on: "hull", x: 17.5, y: 2.6, z: 2.6 },
    look: "chest",
    source: S.arabiaAh,
  },
  {
    id: "boots",
    name: "A pair of boots",
    line: "Brand new! No smelly feet yet.",
    fact: "She carried more than 4,000 boots and shoes to sell in new little towns. That's a LOT of feet!",
    where: { on: "floor", x: 15, y: 8 },
    look: "chest",
    source: S.arabiaM,
  },
  {
    id: "china",
    name: "A china plate",
    line: "Smooth and white, packed in straw.",
    fact: "One barrel had 178 dishes in it! The diggers lifted them out of the mud and the wet straw, one by one.",
    where: { on: "hull", x: 15.6, y: -3, z: 2.5 },
    look: "plate",
    source: S.arabiaAh,
  },
  {
    id: "pickles",
    name: "A jar of PICKLES",
    line: "Sweet pickles. Still bright green!",
    fact: "The museum called them the oldest pickles in the world! One digger took a bite and said it was great.",
    where: { on: "floor", x: 4, y: -11 },
    look: "chest",
    source: S.arabiaAh,
  },
  {
    id: "buttons",
    name: "Lots of buttons",
    line: "Red, blue, white, gold… a whole handful.",
    fact: "She had about 35,000 buttons on board. If you counted one every second, it would take you nearly ten hours!",
    where: { on: "hull", x: -24.4, y: -1.6, z: 2.6 },
    look: "chest",
    source: S.arabiaAh,
  },
  {
    id: "beads",
    name: "Glass beads",
    line: "Tiny shiny beads, in every colour.",
    fact: "Beads like these were on their way to little shops, hundreds of miles up the river. You could sew them on your best clothes.",
    where: { on: "floor", x: -8, y: 11 },
    look: "chest",
    source: S.arabiaS,
  },
  {
    id: "doorknob",
    name: "A doorknob",
    line: "Turn it! Oh. No door.",
    fact: "She was carrying two whole houses in pieces, ready to be put together. Even the doorknobs were packed!",
    where: { on: "floor", x: -16, y: -10 },
    look: "chest",
    source: S.arabiaAh,
  },
  {
    id: "knife",
    name: "A pocket knife",
    line: "Folded shut, with a smooth handle.",
    fact: "The diggers found 328 pocket knives. People on farms used them every single day.",
    where: { on: "hull", x: 16.4, y: 3, z: 2.5 },
    look: "chest",
    source: S.arabiaM,
  },
  {
    id: "perfume",
    name: "A bottle of perfume",
    line: "Sniff! It still smells of flowers.",
    fact: "When the diggers opened a bottle of it, it still smelled nice after 132 years. All they could smell before was mud!",
    where: { on: "floor", x: 9, y: 10 },
    look: "chest",
    source: S.arabiaAh,
  },
  {
    id: "hat",
    name: "A hat",
    line: "A bit squashed. You would be, too.",
    fact: "She had 247 hats on board. Deep in the mud there was no light and no air, so they never rotted away.",
    where: { on: "floor", x: -21, y: 8 },
    look: "chest",
    source: S.arabiaA,
  },
  {
    id: "axe",
    name: "An axe head",
    line: "Heavy! Its wooden handle comes extra.",
    fact: "There were 235 axe heads on board. Settlers used axes to build their houses out of trees.",
    where: { on: "floor", x: 12, y: -10 },
    look: "chest",
    source: S.arabiaM,
  },
  {
    id: "doll",
    name: "A little doll",
    line: "The only one on the whole ship!",
    fact: "Someone had wrapped this china doll in a warm sock and hidden it in a toolbox. A surprise present, maybe?",
    where: { on: "floor", x: -3, y: -12 },
    look: "chest",
    source: S.arabiaAh,
  },
];

export const DIVE_FINDS: Partial<Record<ShipId, readonly DiveFind[]>> = {
  titanic: TITANIC,
  olympic: OLYMPIC,
  lusitania: LUSITANIA,
  britannic: BRITANNIC,
  fitzgerald: FITZGERALD,
  carpathia: CARPATHIA,
  concordia: CONCORDIA,
  poseidon: POSEIDON,
  normandie: NORMANDIE,
  arizona: ARIZONA,
  empress: EMPRESS,
  heritage: HERITAGE,
  triumph: TRIUMPH,
  icon: ICON,
  legend: LEGEND,
  wonder: WONDER,
  endurance: ENDURANCE,
  doria: DORIA,
  elizabeth: ELIZABETH,
  mary: MARY,
  vasa: VASA,
  revenge: REVENGE,
  arabia: ARABIA,
  icecream: ICECREAM,
  lexington: LEXINGTON,
  felicity: FELICITY,
  winterhaven: WINTERHAVEN,
  tokio: TOKIO,
};

const NONE: readonly DiveFind[] = [];

/** Her ship's finds (her own id, not her story's: R4); empty if none. */
export function findsFor(ship: ShipId): readonly DiveFind[] {
  return DIVE_FINDS[ship] ?? NONE;
}
