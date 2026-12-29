#!/usr/bin/env node
/**
 * Screenshots and draw-call counts for the Shipwreck model.
 *
 *   node scripts/shipwreck-model-shots.mjs <baseURL> <outDir> [ship] [livery]
 *
 * Needs a running dev server (`npx next dev --webpack`) at baseURL. Opens
 * the model viewer (`/shipwreck?model`, `&ship=<id>` when given, and
 * `&livery=<id>`, e.g. `cunard-1907`, the Carpathia's `grey-1918` or the
 * Britannic's `liner`) at
 * 1133x744, sets each view with
 * `window.__shipwreck.setModelView`, saves `<outDir>/<id>.png` and writes
 * the last frame's draw calls and triangles to `<outDir>/render-info.json`.
 * Software WebGL, like the other shot scripts, so numbers compare run to run.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [
  baseURL = "http://localhost:3000",
  outDir = ".screenshots/task-3",
  ship = "titanic",
  livery = "",
] = process.argv.slice(2);

// Where each ship's sim breaks her (the Fitzgerald near hatch No. 9).
const BREAK_X = { lusitania: 4, fitzgerald: 18 }[ship] ?? -27.1;
// The Carpathia does not break (her girder holds): no broken shots.
// The Icon class (the Icon, the Legend) breaks only in another ship's wreck
// (a crossover): their set is unbroken, with the dome, water park, funnel,
// keel up and fun paints.
const ICON_CLASS = new Set(["icon", "legend"]);
// The Wonder of the Seas likewise (no wreck of her own).
const UNBROKEN = new Set([
  "carpathia",
  "concordia",
  "poseidon",
  "wonder",
  ...ICON_CLASS,
]);
const COMMON = [
  { id: "bow-day", view: { camera: "bow" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "side-day", view: { camera: "side" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "bridge-day", view: { camera: "bridge" } },
  { id: "boat-deck-day", view: { camera: "boat-deck" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "astern-day", view: { camera: "astern" } },
  { id: "broken-day", view: { camera: "break", breakX: BREAK_X } },
  {
    id: "broken-close-day",
    view: { camera: "break-close", breakX: BREAK_X },
  },
  { id: "night-power-1", view: { camera: "bow", stage: "night", power: 1 } },
  { id: "night-power-0", view: { camera: "bow", stage: "night", power: 0 } },
  { id: "side-medium", view: { camera: "side", quality: "medium" } },
  { id: "side-low", view: { camera: "side", quality: "low" } },
];
// She does not break (R12: her bow bends on landing instead): her port
// bow, the gantry davits and the bent bow in place of the broken views.
const BRITANNIC = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "gantry-day", view: { camera: "gantry" } },
  { id: "bent-bow-day", view: { camera: "bow-port", bowBend: 0.2 } },
  { id: "bent-bow-close-day", view: { camera: "break-close", bowBend: 0.2 } },
];
// The Concordia (never breaks): her port bow with the rock, the funnel and
// its "C", the rock close, and two fun paints (shot last: the paint stays).
const CONCORDIA = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "rock-day", view: { camera: "rock" } },
  { id: "fun-navy-hull", view: { camera: "bow", livery: "fun-navy-hull" } },
  { id: "fun-white-red", view: { camera: "bow", livery: "fun-white-red" } },
];
// The Poseidon (never breaks): her funnel, the ballroom's dome close, keel
// up (rolled 180°: the red bottom, propellers and rudders), two fun paints.
const POSEIDON = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "dome-day", view: { camera: "dome" } },
  { id: "dome-night", view: { camera: "dome", stage: "night", power: 1 } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-navy-hull", view: { camera: "bow", livery: "fun-navy-hull" } },
  { id: "fun-black-red", view: { camera: "bow", livery: "fun-black-red" } },
];
// The Icon of the Seas (unbroken): the AquaDome close by day and lit, the
// water park, her funnel, keel up (her pods), her port bow (the wave on
// both bows) and two fun paints (shot last: the paint stays).
const ICON = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "dome-day", view: { camera: "dome" } },
  { id: "dome-night", view: { camera: "dome", stage: "night", power: 1 } },
  { id: "park-day", view: { camera: "park" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-navy-hull", view: { camera: "bow", livery: "fun-navy-hull" } },
  { id: "fun-black-red", view: { camera: "bow", livery: "fun-black-red" } },
];
// The Wonder of the Seas (unbroken): her forward glass roof, Central Park
// from over the slot, her stern from astern and high astern (the
// AquaTheater's roof, the Ultimate Abyss, the slot), her funnels, keel up
// (her pods), her port bow and two fun paints (shot last: the paint stays).
const WONDER = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "dome-day", view: { camera: "dome" } },
  { id: "park-day", view: { camera: "park" } },
  { id: "stern-aerial-day", view: { camera: "stern-aerial" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "park-night", view: { camera: "park", stage: "night", power: 1 } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-navy-hull", view: { camera: "bow", livery: "fun-navy-hull" } },
  { id: "fun-black-red", view: { camera: "bow", livery: "fun-black-red" } },
];
// The Normandie (does not break at the pier): her port bow, the funnels
// close, keel up (the bulbous forefoot, four propellers), the USS
// Lafayette grey and two fun paints (shot last: the paint stays).
const NORMANDIE = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "lafayette-bow", view: { camera: "bow", livery: "lafayette-1942" } },
  { id: "lafayette-side", view: { camera: "side", livery: "lafayette-1942" } },
  {
    id: "lafayette-bow-port",
    view: { camera: "bow-port", livery: "lafayette-1942" },
  },
  { id: "fun-white-star", view: { camera: "bow", livery: "fun-white-star" } },
  { id: "fun-lavender", view: { camera: "bow", livery: "fun-lavender" } },
];
// The Olympic: her starboard and port broadsides, her A and B decks
// close, then her dazzle on both sides (shot last: the paint stays).
const OLYMPIC = [
  ...COMMON,
  { id: "side-port-day", view: { camera: "side-port" } },
  { id: "decks-day", view: { camera: "decks" } },
  { id: "dazzle-side", view: { camera: "side", livery: "dazzle-1918" } },
  {
    id: "dazzle-side-port",
    view: { camera: "side-port", livery: "dazzle-1918" },
  },
  { id: "dazzle-bow", view: { camera: "bow", livery: "dazzle-1918" } },
  {
    id: "dazzle-bow-port",
    view: { camera: "bow-port", livery: "dazzle-1918" },
  },
  { id: "dazzle-decks", view: { camera: "decks", livery: "dazzle-1918" } },
];
// The Empress of Ireland and the Storstad (neither breaks in her story):
// the port bow, the funnels, keel up and a fun paint (shot last: the paint
// stays).
const EMPRESS = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-cunard", view: { camera: "bow", livery: "fun-cunard" } },
  { id: "fun-cunard-side", view: { camera: "side", livery: "fun-cunard" } },
];
const STORSTAD = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-war-grey", view: { camera: "bow", livery: "fun-war-grey" } },
  { id: "fun-war-grey-side", view: { camera: "side", livery: "fun-war-grey" } },
];
// The American Heritage (does not break in her story): her port side (the
// river side the tanker struck), the stacks, keel up (her flat bottom and
// the wheel), and a fun paint (shot last: the paint stays).
const HERITAGE = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-river-red", view: { camera: "bow", livery: "fun-river-red" } },
  {
    id: "fun-river-red-stern",
    view: { camera: "stern", livery: "fun-river-red" },
  },
];
// The Atlantic Asphalt (no wreck of her own): her port bow, the deck,
// the house and funnel, keel up (her bulb and screw), and her fun paint
// (shot last: the paint stays).
const ASPHALT = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "decks-day", view: { camera: "decks" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-tanker-navy", view: { camera: "bow", livery: "fun-tanker-navy" } },
  {
    id: "fun-tanker-navy-side",
    view: { camera: "side", livery: "fun-tanker-navy" },
  },
];
// The Carnival Triumph (she never sinks in her story): her port bow, the
// whale tail from the side and from ahead, the Lido and the corkscrew
// slide from above, keel up (twin screws and rudders), her 2019 paint and
// a fun paint (shot last: the paint stays).
const TRIUMPH = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "funnel-ahead-day", view: { camera: "funnel-ahead" } },
  { id: "lido-day", view: { camera: "park" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "sunrise-bow", view: { camera: "bow", livery: "sunrise-2019" } },
  {
    id: "sunrise-funnel",
    view: { camera: "funnel", livery: "sunrise-2019" },
  },
  { id: "fun-navy-hull", view: { camera: "bow", livery: "fun-navy-hull" } },
];
// The Endurance (she never breaks): her port side, starboard bow, stern
// (her name and star), dead ahead, her rig close, her port boats, the
// funnel, keel up (her screw and rudder), her night (the stern light),
// the Polaris paint and a fun paint (shot last: the paint stays).
const ENDURANCE = [
  { id: "side-port-day", view: { camera: "side-port" } },
  { id: "bow-day", view: { camera: "bow" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "astern-day", view: { camera: "astern" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "ahead-day", view: { camera: "ahead" } },
  { id: "rig-day", view: { camera: "bridge" } },
  { id: "boat-deck-day", view: { camera: "boat-deck" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "side-day", view: { camera: "side" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "night-power-1", view: { camera: "stern", stage: "night", power: 1 } },
  { id: "night-power-0", view: { camera: "stern", stage: "night", power: 0 } },
  { id: "side-medium", view: { camera: "side-port", quality: "medium" } },
  { id: "side-low", view: { camera: "side-port", quality: "low" } },
  { id: "polaris-side", view: { camera: "side-port", livery: "polaris-1912" } },
  { id: "polaris-bow", view: { camera: "bow", livery: "polaris-1912" } },
  {
    id: "fun-sealer-red",
    view: { camera: "bow-port", livery: "fun-sealer-red" },
  },
];
// The Andrea Doria (she does not break): her port bow, the funnel, the
// pools aft from over her starboard quarter and from high astern, keel up
// (twin screws), her line's later white hull and a fun paint (shot last:
// the paint stays).
const DORIA = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "side-port-day", view: { camera: "side-port" } },
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "pools-day", view: { camera: "park" } },
  { id: "stern-aerial-day", view: { camera: "stern-aerial" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "white-hull-bow", view: { camera: "bow", livery: "italia-white" } },
  {
    id: "white-hull-side",
    view: { camera: "side", livery: "italia-white" },
  },
  { id: "fun-cunard", view: { camera: "bow", livery: "fun-cunard" } },
];
// The Stockholm (no wreck of her own): her port bow, her bow close (the
// part the crash crushes), the funnel, keel up, a fun paint (shot last).
const STOCKHOLM = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "ahead-day", view: { camera: "ahead" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "fun-cunard", view: { camera: "bow", livery: "fun-cunard" } },
];
// The Queen Elizabeth: her port bow and side, the funnels, keel up, the
// Seawise University's white (both sides), a fun paint (shot last).
const ELIZABETH = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "cunard-bow", view: { camera: "bow", livery: "cunard-1946" } },
  { id: "cunard-side", view: { camera: "side", livery: "cunard-1946" } },
  {
    id: "cunard-bow-port",
    view: { camera: "bow-port", livery: "cunard-1946" },
  },
  { id: "fun-white-star", view: { camera: "bow", livery: "fun-white-star" } },
];
// The Queen Mary: her wartime grey (default) bow, side, port bow and
// funnels, keel up; her Cunard colours (bow, side, port bow, funnels); a fun
// paint (shot last: the paint stays).
const MARY = [
  ...COMMON.filter((s) => !s.id.startsWith("broken")),
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "keel-up-day", view: { camera: "keel", roll: 180 } },
  { id: "cunard-bow", view: { camera: "bow", livery: "cunard-1936" } },
  { id: "cunard-side", view: { camera: "side", livery: "cunard-1936" } },
  {
    id: "cunard-bow-port",
    view: { camera: "bow-port", livery: "cunard-1936" },
  },
  { id: "cunard-funnel", view: { camera: "funnel", livery: "cunard-1936" } },
  { id: "fun-white-star", view: { camera: "bow", livery: "fun-white-star" } },
];
// The Vasa (she does not break): her port side and bow (her sails full to
// port), her stern and its carvings, the lion, her rig, her gunports, the
// three tiers, her museum paint, and three fun paints (shot last).
const VASA = [
  { id: "side-port-day", view: { camera: "side-port" } },
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "bow-day", view: { camera: "bow" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "astern-day", view: { camera: "astern" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "rig-day", view: { camera: "bridge" } },
  { id: "gunports-day", view: { camera: "decks" } },
  { id: "ahead-day", view: { camera: "ahead" } },
  { id: "side-day", view: { camera: "side" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "keel-day", view: { camera: "keel" } },
  { id: "night-power-0", view: { camera: "bow-port", stage: "night" } },
  { id: "side-medium", view: { camera: "side-port", quality: "medium" } },
  { id: "bow-medium", view: { camera: "bow-port", quality: "medium" } },
  { id: "side-low", view: { camera: "side-port", quality: "low" } },
  { id: "bow-low", view: { camera: "bow-port", quality: "low" } },
  {
    id: "museum-side",
    view: { camera: "side-port", livery: "museum-today" },
  },
  {
    id: "museum-stern",
    view: { camera: "stern-close", livery: "museum-today" },
  },
  { id: "museum-bow", view: { camera: "bow-close", livery: "museum-today" } },
  {
    id: "fun-black-gold",
    view: { camera: "bow-port", livery: "fun-black-gold" },
  },
  {
    id: "fun-royal-blue",
    view: { camera: "bow-port", livery: "fun-royal-blue" },
  },
  {
    id: "fun-ochre-green",
    view: { camera: "bow-port", livery: "fun-ochre-green" },
  },
];
// The Lexington (she does not break): her starboard side (the island and
// funnel), both bows, her stern, the island and the funnel close, her
// planes, the three tiers, her two other real paints, two fun paints
// (shot last: the paint stays).
const LEXINGTON = [
  { id: "side-day", view: { camera: "side" } },
  { id: "bow-day", view: { camera: "bow" } },
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "island-day", view: { camera: "bridge" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "planes-day", view: { camera: "decks" } },
  { id: "planes-close-day", view: { camera: "boat-deck" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "side-port-day", view: { camera: "side-port" } },
  { id: "keel-day", view: { camera: "keel" } },
  { id: "side-medium", view: { camera: "side", quality: "medium" } },
  { id: "bow-medium", view: { camera: "bow", quality: "medium" } },
  { id: "side-low", view: { camera: "side", quality: "low" } },
  { id: "bow-low", view: { camera: "bow", quality: "low" } },
  {
    id: "dark-grey-bow",
    view: { camera: "bow", livery: "measure-one-1941" },
  },
  {
    id: "dark-grey-side",
    view: { camera: "side", livery: "measure-one-1941" },
  },
  { id: "light-grey-bow", view: { camera: "bow", livery: "light-grey-1938" } },
  {
    id: "light-grey-funnel",
    view: { camera: "funnel", livery: "light-grey-1938" },
  },
  {
    id: "fun-white-fleet",
    view: { camera: "bow", livery: "fun-white-fleet" },
  },
  { id: "fun-dazzle", view: { camera: "bow", livery: "fun-dazzle" } },
];
// The Felicity Ace: her round nose, her bridge and lifeboat, both ramps.
const FELICITY = [
  { id: "bow-day", view: { camera: "bow" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "side-day", view: { camera: "side" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "bridge-day", view: { camera: "bridge" } },
  { id: "ramp-day", view: { camera: "decks" } },
  { id: "funnel-day", view: { camera: "funnel" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "side-medium", view: { camera: "side", quality: "medium" } },
  { id: "bow-low", view: { camera: "bow", quality: "low" } },
];
// The Queen Anne's Revenge: the concept picture's side, her guns, her lit
// stern windows, her flag and rig, the three tiers and her night.
const REVENGE = [
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "bow-day", view: { camera: "bow" } },
  { id: "side-day", view: { camera: "side" } },
  { id: "side-port-day", view: { camera: "side-port" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "astern-day", view: { camera: "astern" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "flag-day", view: { camera: "funnel" } },
  { id: "guns-day", view: { camera: "decks" } },
  { id: "windows-day", view: { camera: "boat-deck" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "ahead-day", view: { camera: "ahead" } },
  { id: "keel-day", view: { camera: "keel" } },
  { id: "night", view: { camera: "stern", stage: "night", power: 1 } },
  { id: "side-medium", view: { camera: "side", quality: "medium" } },
  { id: "bow-low", view: { camera: "bow", quality: "low" } },
];
// The $1 Yacht: her two pictures' angles (ref-01, high off her starboard
// quarter; ref-00, from above her port bow), her bow, side and stern, her
// name, her flybridge, her bottom, the three tiers, her night, and all her
// fun paints (shot last: the paint stays).
const WINTERHAVEN = [
  { id: "stern-aerial-day", view: { camera: "stern-aerial" } },
  { id: "aerial-day", view: { camera: "aerial" } },
  { id: "bow-day", view: { camera: "bow" } },
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "ahead-day", view: { camera: "ahead" } },
  { id: "side-day", view: { camera: "side" } },
  { id: "side-port-day", view: { camera: "side-port" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "astern-day", view: { camera: "astern" } },
  { id: "bridge-day", view: { camera: "bridge" } },
  { id: "flybridge-day", view: { camera: "boat-deck" } },
  { id: "windows-day", view: { camera: "decks" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "keel-day", view: { camera: "keel" } },
  {
    id: "night-power-1",
    view: { camera: "stern", stage: "night", power: 1 },
  },
  {
    id: "stern-medium",
    view: { camera: "stern-aerial", quality: "medium" },
  },
  { id: "stern-low", view: { camera: "stern-aerial", quality: "low" } },
  { id: "bow-low", view: { camera: "bow", quality: "low" } },
  ...["billion-gold", "navy", "seafoam", "red", "duck", "grey"].flatMap((p) => {
    const livery = p === "billion-gold" ? `fun-${p}` : `fun-yacht-${p}`;
    return [
      { id: `${p}-bow`, view: { camera: "bow", livery } },
      { id: `${p}-stern`, view: { camera: "stern-aerial", livery } },
      { id: `${p}-name`, view: { camera: "stern-close", livery } },
    ];
  }),
];
// The steamboat Arabia: her white upper works, wheel boxes, chimneys, the
// foredeck the tree comes up through, three tiers and her night.
const ARABIA = [
  { id: "bow-day", view: { camera: "bow" } },
  { id: "bow-port-day", view: { camera: "bow-port" } },
  { id: "side-day", view: { camera: "side" } },
  { id: "stern-day", view: { camera: "stern" } },
  { id: "bow-close-day", view: { camera: "bow-close" } },
  { id: "stern-close-day", view: { camera: "stern-close" } },
  { id: "wheel-day", view: { camera: "funnel" } },
  { id: "decks-day", view: { camera: "decks" } },
  { id: "bridge-day", view: { camera: "bridge" } },
  { id: "top-day", view: { camera: "top" } },
  { id: "keel-day", view: { camera: "keel" } },
  { id: "night", view: { camera: "bow", stage: "night", power: 1 } },
  { id: "side-medium", view: { camera: "side", quality: "medium" } },
  { id: "bow-low", view: { camera: "bow", quality: "low" } },
  { id: "fun-river-green", view: { camera: "bow", livery: "fun-river-green" } },
];
const SHOTS =
  ship === "winterhaven"
    ? WINTERHAVEN
    : ship === "arabia"
      ? ARABIA
      : ship === "revenge"
        ? REVENGE
        : ship === "felicity"
          ? FELICITY
          : ship === "lexington"
            ? LEXINGTON
            : ship === "vasa"
              ? VASA
              : ship === "mary"
                ? MARY
                : ship === "elizabeth"
                  ? ELIZABETH
                  : ship === "doria"
                    ? DORIA
                    : ship === "stockholm"
                      ? STOCKHOLM
                      : ship === "endurance"
                        ? ENDURANCE
                        : ship === "triumph"
                          ? TRIUMPH
                          : ship === "asphalt"
                            ? ASPHALT
                            : ship === "heritage"
                              ? HERITAGE
                              : ship === "empress"
                                ? EMPRESS
                                : ship === "storstad"
                                  ? STORSTAD
                                  : ship === "olympic"
                                    ? OLYMPIC
                                    : ship === "britannic"
                                      ? BRITANNIC
                                      : ship === "poseidon"
                                        ? POSEIDON
                                        : ICON_CLASS.has(ship)
                                          ? ICON
                                          : ship === "wonder"
                                            ? WONDER
                                            : ship === "normandie"
                                              ? NORMANDIE
                                              : ship === "concordia"
                                                ? CONCORDIA
                                                : UNBROKEN.has(ship)
                                                  ? COMMON.filter(
                                                      (s) =>
                                                        s.view.breakX ===
                                                        undefined
                                                    )
                                                  : COMMON;
const BASE = {
  breakX: null,
  power: 0,
  flicker: 0,
  quality: "high",
  camera: "bow",
  stage: "day",
  bowBend: 0,
  roll: 0,
};

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({
  // e.g. SHIPWRECK_BROWSER=chrome where the bundled Chromium won't start.
  channel: process.env.SHIPWRECK_BROWSER || undefined,
  args: [
    "--mute-audio",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
const results = {};
try {
  const page = await browser.newPage({
    viewport: { width: 1133, height: 744 },
  });
  page.on("pageerror", (e) => console.error("pageerror", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error("console", m.text());
  });
  await page.goto(
    `${baseURL}/shipwreck?model${ship === "titanic" ? "" : `&ship=${ship}`}${
      livery ? `&livery=${livery}` : ""
    }`
  );
  // The dev build's corner badge is not part of the model.
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page.waitForFunction(
    () => window.__shipwreck?.getModelInfo?.()?.ready === true,
    null,
    { timeout: 180_000 }
  );
  for (const shot of SHOTS) {
    const only = process.env.SHOTS_ONLY;
    if (only && !only.split(",").includes(shot.id)) continue;
    await page.evaluate((v) => window.__shipwreck.setModelView(v), {
      ...BASE,
      ...shot.view,
    });
    await page.waitForFunction(
      () => window.__shipwreck?.getModelInfo?.()?.ready === true,
      null,
      { timeout: 120_000 }
    );
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => window.__shipwreck.getModelInfo());
    results[shot.id] = info;
    await page.screenshot({ path: join(outDir, `${shot.id}.png`) });
    console.log(shot.id, JSON.stringify(info));
  }
} finally {
  await browser.close();
}
writeFileSync(
  join(outDir, "render-info.json"),
  JSON.stringify(results, null, 2)
);
