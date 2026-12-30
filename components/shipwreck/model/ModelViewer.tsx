"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  EffectComposer,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  Color,
  Fog,
  PMREMGenerator,
  Vector3,
  type Mesh,
  type PerspectiveCamera,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { arizona } from "@/lib/shipwreck/ships/arizona";
import { carpathia } from "@/lib/shipwreck/ships/carpathia";
import { britannic } from "@/lib/shipwreck/ships/britannic";
import { concordia } from "@/lib/shipwreck/ships/concordia";
import { doria } from "@/lib/shipwreck/ships/doria";
import { empress } from "@/lib/shipwreck/ships/empress";
import { endurance } from "@/lib/shipwreck/ships/endurance";
import { fitzgerald } from "@/lib/shipwreck/ships/fitzgerald";
import { asphalt } from "@/lib/shipwreck/ships/asphalt";
import { heritage } from "@/lib/shipwreck/ships/heritage";
import { icon, isIconClass } from "@/lib/shipwreck/ships/icon";
import { legend } from "@/lib/shipwreck/ships/legend";
import { wonder } from "@/lib/shipwreck/ships/wonder";
import { lusitania } from "@/lib/shipwreck/ships/lusitania";
import { normandie } from "@/lib/shipwreck/ships/normandie";
import { olympic } from "@/lib/shipwreck/ships/olympic";
import { poseidon } from "@/lib/shipwreck/ships/poseidon";
import { stockholm } from "@/lib/shipwreck/ships/stockholm";
import { elizabeth } from "@/lib/shipwreck/ships/elizabeth";
import { mary } from "@/lib/shipwreck/ships/mary";
import { vasa } from "@/lib/shipwreck/ships/vasa";
import { lexington } from "@/lib/shipwreck/ships/lexington";
import { felicity } from "@/lib/shipwreck/ships/felicity";
import { tokio } from "@/lib/shipwreck/ships/tokio";
import { winterhaven } from "@/lib/shipwreck/ships/winterhaven";
import { arabia } from "@/lib/shipwreck/ships/arabia";
import { icecream } from "@/lib/shipwreck/ships/icecream";
import { revenge } from "@/lib/shipwreck/ships/revenge";
import { storstad } from "@/lib/shipwreck/ships/storstad";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { triumph } from "@/lib/shipwreck/ships/triumph";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type {
  ModelInfo,
  ModelViewOptions,
  ShipwreckModelHooks,
} from "@/lib/shipwreck/testHooks";
import TitanicModel from "./TitanicModel";
import { applyBowBend } from "./bowBend";
import { createRockMesh, disposeRockMesh } from "./rock";
import type { TitanicHandles } from "./shipModel";
import { THUMB_SEA, THUMB_SKY, fitThumbCamera, thumbSky } from "./thumbStage";

/**
 * A neutral stage for checking the model (`/shipwreck?model`, dev and e2e
 * builds only; `&ship=lusitania`, `&ship=fitzgerald`, `&ship=carpathia`,
 * `&ship=britannic`, `&ship=concordia`, `&ship=poseidon`, `&ship=olympic`, `&ship=icon`, `&ship=legend`, `&ship=wonder`, `&ship=normandie`, `&ship=arizona`, `&ship=empress` or
 * `&ship=storstad`, `&ship=heritage`, `&ship=asphalt`, `&ship=triumph`,
 * `&ship=endurance`, `&ship=doria`, `&ship=stockholm`, `&ship=elizabeth`, `&ship=mary`, `&ship=vasa` or `&ship=lexington`): orbit controls, a day light or
 * the night with bloom (`&livery=<id>` picks a livery, e.g.
 * `&ship=lusitania&livery=cunard-1907` or the Carpathia's `grey-1918`; the
 * old `&paint=dazzle|grey|cunard` still names hers, and the Britannic's
 * 1.4 `&paint=liner` hers), and
 * `window.__shipwreck.setModelView` to set the break, lights, quality, a
 * camera preset and the livery (repainted live, no rebuild).
 */

type Required3 = Required<Omit<ModelViewOptions, "livery" | "look">> &
  Pick<ModelViewOptions, "look">;

const DEFAULT_VIEW: Required3 = {
  breakX: null,
  power: 0,
  flicker: 0,
  quality: "high",
  camera: "bow",
  stage: "day",
  bowBend: 0,
  roll: 0,
};

/** Camera presets (three.js axes: +x forward, +y up, +z starboard). */
const CAMERAS: Record<
  Required3["camera"],
  { pos: number[]; target: number[] }
> = {
  bow: { pos: [245, 46, 150], target: [30, 18, 0] },
  stern: { pos: [-222, -4, 62], target: [-122, 7, 0] },
  side: { pos: [0, 24, 470], target: [-4, 24, 0] },
  top: { pos: [-4, 390, 18], target: [-4, 0, 0] },
  break: { pos: [10, 40, 420], target: [-20, 18, 0] },
  bridge: { pos: [118, 48, 66], target: [52, 30, 0] },
  "bow-close": { pos: [168, 30, 62], target: [104, 19, 0] },
  "stern-close": { pos: [-176, 22, 52], target: [-118, 16, 0] },
  astern: { pos: [-172, 17, 0], target: [-130, 15.5, 0] },
  "break-close": { pos: [-2, 34, 72], target: [-27, 14, 0] },
  "boat-deck": { pos: [52, 40, 52], target: [18, 26, 6] },
  "bow-port": { pos: [245, 46, -150], target: [30, 18, 0] },
  gantry: { pos: [-20, 44, 48], target: [-50, 32, 6] },
  funnel: { pos: [-10, 66, 40], target: [-52, 56, 0] },
  // A funnel from ahead (the Carnival Triumph's whale tail's V).
  "funnel-ahead": { pos: [30, 62, 4], target: [-40, 52, 0] },
  rock: { pos: [-55, 9, -45], target: [-86, 4, -17] },
  dome: { pos: [40, 70, 60], target: [-3, 54, 0] },
  keel: { pos: [-230, 75, 120], target: [-80, 38, 0] },
  "side-port": { pos: [0, 24, -470], target: [-4, 24, 0] },
  // A and B decks close, from the starboard bow quarter.
  decks: { pos: [104, 30, 66], target: [36, 24, 0] },
  // The Icon's water park, from over her starboard quarter.
  park: { pos: [-100, 96, 80], target: [-156, 62, 0] },
  // From the air off her port quarter, and from high astern.
  aerial: { pos: [-260, 200, -230], target: [10, 20, 0] },
  "stern-aerial": { pos: [-300, 220, 0], target: [-40, 20, 0] },
  // Dead ahead, a little low (the Endurance's bow-on).
  ahead: { pos: [330, 24, 0], target: [0, 26, 0] },
  // Her picture in the game: only a start, `fitThumbCamera` fits it to her.
  thumb: { pos: [245, 60, 180], target: [0, 18, 0] },
};

/** Presets reframed for a ship whose stern is not the Titanic's. */
const SHIP_CAMERAS: Partial<Record<ShipSpec["id"], Partial<typeof CAMERAS>>> = {
  lusitania: {
    stern: { pos: [-205, 2, 120], target: [-62, 13, 0] },
    "stern-close": { pos: [-168, 20, 56], target: [-104, 12, 0] },
    astern: { pos: [-160, 17, 0], target: [-118, 15.5, 0] },
  },
  // Her sister's hull: the Titanic's frames, with views of her gantry
  // davits (the aft sets from the starboard quarter) and her bent bow.
  britannic: {
    gantry: { pos: [-4, 46, 46], target: [-46, 33, 8] },
    bridge: { pos: [112, 36, 30], target: [74, 30, 0] },
    "break-close": { pos: [150, 10, -95], target: [92, 12, 0] },
  },
  // A 729 ft laker: houses at the ends, the hatches between.
  fitzgerald: {
    bow: { pos: [225, 40, 140], target: [30, 10, 0] },
    stern: { pos: [-185, 12, 82], target: [-92, 4, 0] },
    side: { pos: [0, 16, 400], target: [0, 12, 0] },
    top: { pos: [0, 330, 16], target: [0, 0, 0] },
    break: { pos: [10, 34, 360], target: [10, 12, 0] },
    bridge: { pos: [138, 30, 46], target: [97, 20, 0] },
    "bow-close": { pos: [142, 15, 34], target: [100, 11.5, 0] },
    "stern-close": { pos: [-150, 12, 46], target: [-108, 6, 0] },
    astern: { pos: [-150, 14, 0], target: [-110, 10, 0] },
    "break-close": { pos: [40, 30, 60], target: [18, 12, 0] },
    "boat-deck": { pos: [-56, 30, 44], target: [-92, 19, 0] },
  },
  // A 290 m cruise ship, 14 decks: everything further and higher.
  concordia: {
    bow: { pos: [310, 80, 240], target: [10, 30, 0] },
    "bow-port": { pos: [300, 70, -250], target: [-10, 26, 0] },
    stern: { pos: [-235, 22, 150], target: [-105, 16, 0] },
    side: { pos: [0, 34, 600], target: [6, 30, 0] },
    top: { pos: [6, 540, 24], target: [6, 0, 0] },
    bridge: { pos: [195, 44, 34], target: [100, 36, 0] },
    "boat-deck": { pos: [46, 30, 52], target: [8, 25, 16] },
    "bow-close": { pos: [196, 24, 66], target: [126, 16, 0] },
    "stern-close": { pos: [-190, 6, 58], target: [-122, 5, 0] },
    astern: { pos: [-210, 34, 0], target: [-130, 26, 0] },
  },
  // A made-up 305 m cruise ship, 15 decks: the Concordia's frames, a
  // little further; her funnel aft and the ballroom's dome.
  poseidon: {
    bow: { pos: [330, 82, 255], target: [14, 30, 0] },
    "bow-port": { pos: [320, 72, -265], target: [-6, 26, 0] },
    stern: { pos: [-250, 22, 160], target: [-112, 14, 0] },
    side: { pos: [0, 34, 640], target: [6, 30, 0] },
    top: { pos: [6, 580, 24], target: [6, 0, 0] },
    bridge: { pos: [200, 44, 40], target: [105, 36, 0] },
    "boat-deck": { pos: [46, 30, 54], target: [8, 25, 16] },
    "bow-close": { pos: [210, 24, 70], target: [138, 16, 0] },
    "stern-close": { pos: [-200, 6, 60], target: [-132, 5, 0] },
    astern: { pos: [-225, 34, 0], target: [-140, 26, 0] },
    funnel: { pos: [-20, 72, 55], target: [-74, 60, 0] },
  },
  // The Icon of the Seas: 365 m and 20 decks, the AquaDome forward and
  // the water park aft on top, three pods: everything further and higher.
  icon: {
    bow: { pos: [420, 105, 325], target: [16, 36, 0] },
    "bow-port": { pos: [405, 95, -335], target: [-6, 32, 0] },
    stern: { pos: [-330, 34, 215], target: [-140, 22, 0] },
    side: { pos: [0, 44, 800], target: [2, 38, 0] },
    top: { pos: [2, 720, 30], target: [2, 0, 0] },
    bridge: { pos: [200, 60, 66], target: [105, 46, 0] },
    "boat-deck": { pos: [36, 34, 64], target: [-4, 28, 18] },
    "bow-close": { pos: [262, 30, 88], target: [172, 16, 0] },
    "stern-close": { pos: [-250, 8, 80], target: [-168, 8, 0] },
    astern: { pos: [-300, 56, 0], target: [-172, 42, 0] },
    funnel: { pos: [-44, 92, 62], target: [-92, 72, 0] },
    dome: { pos: [200, 80, 80], target: [102, 58, 0] },
    park: { pos: [-75, 96, 80], target: [-131, 62, 0] },
    aerial: { pos: [-360, 260, -300], target: [10, 30, 0] },
    "stern-aerial": { pos: [-400, 300, 0], target: [-40, 30, 0] },
    keel: { pos: [-290, 90, 150], target: [-110, 40, 0] },
    break: { pos: [10, 50, 560], target: [-20, 34, 0] },
    "break-close": { pos: [20, 50, 110], target: [-20, 30, 0] },
  },
  // The Wonder of the Seas: 362 m and 18 decks, the Icon's frames for her
  // size; her bridge further forward, her funnels and her two glass roofs
  // where hers are, Central Park looked down into from over the slot, and
  // her stern (the AquaTheater's roof, the slot, the Ultimate Abyss).
  wonder: {
    bow: { pos: [420, 105, 325], target: [16, 36, 0] },
    "bow-port": { pos: [405, 95, -335], target: [-6, 32, 0] },
    stern: { pos: [-330, 34, 215], target: [-140, 22, 0] },
    side: { pos: [0, 44, 800], target: [2, 38, 0] },
    top: { pos: [2, 720, 30], target: [2, 0, 0] },
    bridge: { pos: [215, 66, 70], target: [130, 52, 0] },
    "boat-deck": { pos: [36, 34, 64], target: [-4, 28, 18] },
    "bow-close": { pos: [262, 30, 88], target: [172, 16, 0] },
    "stern-close": { pos: [-250, 8, 80], target: [-168, 8, 0] },
    astern: { pos: [-290, 70, 0], target: [-160, 46, 0] },
    funnel: { pos: [0, 98, 78], target: [-58, 74, 0] },
    dome: { pos: [190, 95, 85], target: [80, 66, 0] },
    park: { pos: [-95, 125, 12], target: [5, 40, 0] },
    aerial: { pos: [-360, 260, -300], target: [10, 30, 0] },
    "stern-aerial": { pos: [-400, 300, 0], target: [-40, 30, 0] },
    keel: { pos: [-290, 90, 150], target: [-110, 40, 0] },
  },
  // The Carnival Triumph: 273 m, 14 decks, the tall forward block, the
  // whale tail aft of midships, the corkscrew slide over the Lido.
  triumph: {
    bow: { pos: [300, 78, 230], target: [10, 30, 0] },
    "bow-port": { pos: [290, 70, -240], target: [-6, 28, 0] },
    stern: { pos: [-235, 46, 160], target: [-95, 26, 0] },
    side: { pos: [0, 32, 560], target: [6, 32, 0] },
    top: { pos: [6, 500, 24], target: [6, 0, 0] },
    bridge: { pos: [175, 44, 52], target: [100, 36, 0] },
    "boat-deck": { pos: [40, 30, 52], target: [0, 24, 16] },
    "bow-close": { pos: [190, 26, 66], target: [118, 20, 0] },
    "stern-close": { pos: [-185, 16, 58], target: [-120, 12, 0] },
    astern: { pos: [-215, 42, 0], target: [-125, 30, 0] },
    funnel: { pos: [-34, 58, 74], target: [-46, 53, 0] },
    "funnel-ahead": { pos: [18, 60, 6], target: [-42, 53, 0] },
    park: { pos: [62, 92, 48], target: [-8, 40, 0] },
    keel: { pos: [-250, 72, 130], target: [-90, 30, 0] },
  },
  // The Normandie: 314 m, her three funnels high amidships, the
  // whaleback forward and the terraces aft.
  normandie: {
    bow: { pos: [330, 70, 210], target: [20, 26, 0] },
    "bow-port": { pos: [330, 70, -210], target: [20, 26, 0] },
    stern: { pos: [-290, 30, 160], target: [-120, 18, 0] },
    side: { pos: [0, 30, 560], target: [2, 28, 0] },
    top: { pos: [2, 520, 22], target: [2, 0, 0] },
    bridge: { pos: [160, 52, 60], target: [90, 38, 0] },
    "boat-deck": { pos: [40, 42, 56], target: [4, 32, 10] },
    "bow-close": { pos: [205, 38, 66], target: [138, 26, 0] },
    "stern-close": { pos: [-215, 20, 60], target: [-146, 16, 0] },
    astern: { pos: [-225, 30, 0], target: [-150, 22, 0] },
    funnel: { pos: [10, 70, 60], target: [-20, 48, 0] },
    keel: { pos: [-250, 80, 140], target: [-80, 30, 0] },
    break: { pos: [10, 46, 480], target: [-20, 24, 0] },
    "break-close": { pos: [10, 40, 90], target: [-20, 22, 0] },
  },
  // The Arizona: 185 m, four turrets, two tripod masts, one funnel.
  arizona: {
    bow: { pos: [200, 50, 130], target: [30, 18, 0] },
    stern: { pos: [-190, 30, 110], target: [-50, 16, 0] },
    side: { pos: [0, 30, 340], target: [0, 22, 0] },
    top: { pos: [0, 320, 14], target: [0, 0, 0] },
    bridge: { pos: [70, 40, 50], target: [24, 28, 0] },
    "bow-close": { pos: [110, 26, 50], target: [50, 16, 0] },
    "stern-close": { pos: [-120, 22, 50], target: [-60, 16, 0] },
    astern: { pos: [-150, 24, 0], target: [-90, 14, 0] },
    funnel: { pos: [20, 50, 50], target: [0, 30, 0] },
    keel: { pos: [-150, 50, 90], target: [-40, 14, 0] },
    break: { pos: [5, 32, 300], target: [0, 16, 0] },
    "break-close": { pos: [10, 30, 60], target: [-10, 15, 0] },
  },
  // A 570 ft liner: two funnels, two masts, wells fore and aft.
  empress: {
    bow: { pos: [200, 46, 135], target: [22, 18, 0] },
    "bow-port": { pos: [200, 46, -135], target: [22, 18, 0] },
    stern: { pos: [-180, 22, 100], target: [-62, 14, 0] },
    side: { pos: [0, 24, 340], target: [-2, 22, 0] },
    top: { pos: [-2, 310, 14], target: [-2, 0, 0] },
    break: { pos: [5, 32, 310], target: [0, 18, 0] },
    bridge: { pos: [70, 38, 46], target: [30, 28, 0] },
    "bow-close": { pos: [126, 26, 50], target: [74, 17, 0] },
    "stern-close": { pos: [-134, 18, 46], target: [-84, 12, 0] },
    astern: { pos: [-136, 18, 0], target: [-92, 14, 0] },
    "break-close": { pos: [10, 30, 60], target: [-10, 18, 0] },
    "boat-deck": { pos: [40, 36, 40], target: [6, 25, 6] },
    funnel: { pos: [40, 50, 50], target: [4, 36, 0] },
    keel: { pos: [-170, 60, 100], target: [-60, 18, 0] },
  },
  // A 214 m liner of 1953: one big funnel, the bridge forward, the
  // terraces and pools aft ("park": the pools from over her starboard
  // quarter).
  doria: {
    bow: { pos: [236, 50, 150], target: [26, 20, 0] },
    "bow-port": { pos: [236, 50, -150], target: [26, 20, 0] },
    stern: { pos: [-214, 34, 112], target: [-70, 18, 0] },
    side: { pos: [0, 24, 400], target: [-2, 24, 0] },
    "side-port": { pos: [0, 24, -400], target: [-2, 24, 0] },
    top: { pos: [-2, 360, 16], target: [-2, 0, 0] },
    bridge: { pos: [96, 40, 52], target: [44, 30, 0] },
    "bow-close": { pos: [150, 30, 58], target: [88, 20, 0] },
    "stern-close": { pos: [-160, 30, 56], target: [-98, 18, 0] },
    astern: { pos: [-170, 26, 0], target: [-108, 18, 0] },
    "boat-deck": { pos: [52, 40, 50], target: [-10, 26, 8] },
    funnel: { pos: [40, 50, 52], target: [-2, 36, 0] },
    park: { pos: [-108, 66, 64], target: [-74, 22, 0] },
    "stern-aerial": { pos: [-280, 200, 0], target: [-40, 20, 0] },
    keel: { pos: [-200, 70, 112], target: [-70, 18, 0] },
  },
  // The Queen Elizabeth: 314 m, her two funnels high amidships, the
  // terraces aft (a sister of her size, the Queen Mary, would share
  // these).
  elizabeth: {
    bow: { pos: [330, 70, 210], target: [20, 28, 0] },
    "bow-port": { pos: [330, 70, -210], target: [20, 28, 0] },
    stern: { pos: [-290, 30, 160], target: [-120, 20, 0] },
    side: { pos: [0, 30, 560], target: [2, 30, 0] },
    "side-port": { pos: [0, 30, -560], target: [2, 30, 0] },
    top: { pos: [2, 520, 22], target: [2, 0, 0] },
    bridge: { pos: [160, 54, 60], target: [86, 40, 0] },
    "boat-deck": { pos: [40, 44, 56], target: [4, 35, 10] },
    "bow-close": { pos: [205, 40, 66], target: [138, 28, 0] },
    "stern-close": { pos: [-215, 22, 60], target: [-146, 18, 0] },
    astern: { pos: [-225, 32, 0], target: [-150, 24, 0] },
    funnel: { pos: [40, 72, 60], target: [6, 50, 0] },
    keel: { pos: [-250, 80, 140], target: [-80, 30, 0] },
  },
  // The Queen Mary: 311 m, her sister's size; three funnels amidships,
  // the raised forecastle and well deck forward, the terraces aft.
  mary: {
    bow: { pos: [330, 70, 210], target: [20, 28, 0] },
    "bow-port": { pos: [330, 70, -210], target: [20, 28, 0] },
    stern: { pos: [-290, 30, 160], target: [-120, 20, 0] },
    side: { pos: [0, 30, 560], target: [2, 30, 0] },
    "side-port": { pos: [0, 30, -560], target: [2, 30, 0] },
    top: { pos: [2, 520, 22], target: [2, 0, 0] },
    bridge: { pos: [170, 54, 60], target: [90, 38, 0] },
    "boat-deck": { pos: [40, 44, 56], target: [4, 35, 10] },
    "bow-close": { pos: [200, 40, 66], target: [128, 30, 0] },
    "stern-close": { pos: [-210, 22, 60], target: [-142, 18, 0] },
    astern: { pos: [-220, 32, 0], target: [-146, 24, 0] },
    funnel: { pos: [40, 72, 70], target: [8, 50, 0] },
    keel: { pos: [-250, 80, 140], target: [-80, 30, 0] },
  },
  // The Vasa: 47.5 m between perpendiculars, 69 m sparred, her main truck
  // 52.5 m over her keel; her sails full to port (so the port views show
  // their bellies). "bridge" is her rig close, "bow-close" the lion and
  // the beakhead, "stern-close" and "astern" the carved stern, "decks" a
  // row of her gunports with their lids up.
  vasa: {
    bow: { pos: [92, 30, 78], target: [8, 22, 0] },
    "bow-port": { pos: [92, 30, -78], target: [8, 22, 0] },
    stern: { pos: [-82, 22, 62], target: [-2, 19, 0] },
    side: { pos: [8, 25, 168], target: [8, 25, 0] },
    "side-port": { pos: [8, 25, -168], target: [8, 25, 0] },
    top: { pos: [8, 175, 6], target: [8, 0, 0] },
    ahead: { pos: [125, 16, 0], target: [10, 22, 0] },
    bridge: { pos: [36, 44, -46], target: [2, 34, 0] },
    "bow-close": { pos: [50, 15, -22], target: [30, 11, 0] },
    "stern-close": { pos: [-46, 19, -26], target: [-23, 15, 0] },
    astern: { pos: [-52, 16, 0], target: [-25, 15.5, 0] },
    decks: { pos: [12, 9.5, -24], target: [1, 7.6, -5] },
    keel: { pos: [-64, 32, 52], target: [-4, 6, 0] },
  },
  // The Lexington: 270 m and long and flat, her island and funnel on her
  // starboard side (three.js +z), her mast truck 58 m over her keel.
  // "bridge" is the island close, "funnel" the funnel's slab, "decks" her
  // planes parked aft from over her island, "boat-deck" the planes close.
  lexington: {
    bow: { pos: [300, 80, 210], target: [10, 20, 0] },
    "bow-port": { pos: [300, 80, -210], target: [10, 20, 0] },
    stern: { pos: [-290, 70, 180], target: [-20, 20, 0] },
    side: { pos: [2, 30, 500], target: [2, 26, 0] },
    "side-port": { pos: [2, 30, -500], target: [2, 26, 0] },
    top: { pos: [2, 440, 16], target: [2, 0, 0] },
    ahead: { pos: [330, 30, 0], target: [0, 28, 0] },
    bridge: { pos: [72, 50, 92], target: [16, 38, 12] },
    funnel: { pos: [-55, 58, 90], target: [-2, 38, 12] },
    decks: { pos: [-20, 58, 48], target: [-86, 23, 0] },
    "boat-deck": { pos: [-48, 30, 34], target: [-76, 24, 2] },
    "bow-close": { pos: [182, 36, 74], target: [112, 18, 0] },
    "stern-close": { pos: [-196, 34, 74], target: [-118, 18, 0] },
    astern: { pos: [-225, 28, 0], target: [-130, 18, 0] },
    keel: { pos: [-290, 90, 170], target: [-80, 20, 0] },
  },
  // The Felicity Ace: a 200 m car carrier, a tall box 35 m over her keel.
  // "bridge" is her bridge and lifeboat, "decks" her side ramp midships,
  // "stern-close" her folded stern ramp, "bow-close" her round nose.
  felicity: {
    bow: { pos: [215, 46, 150], target: [8, 18, 0] },
    "bow-port": { pos: [215, 46, -150], target: [8, 18, 0] },
    stern: { pos: [-215, 48, 130], target: [-14, 18, 0] },
    side: { pos: [0, 24, 360], target: [0, 22, 0] },
    "side-port": { pos: [0, 24, -360], target: [0, 22, 0] },
    top: { pos: [0, 330, 12], target: [0, 0, 0] },
    ahead: { pos: [230, 24, 0], target: [60, 20, 0] },
    bridge: { pos: [112, 56, 62], target: [66, 38, 0] },
    funnel: { pos: [-40, 56, 52], target: [-72, 38, 0] },
    decks: { pos: [26, 26, 78], target: [4, 22, 14] },
    "boat-deck": { pos: [64, 46, 46], target: [58, 36, 12] },
    "bow-close": { pos: [140, 26, 58], target: [80, 22, 2] },
    "stern-close": { pos: [-150, 34, 56], target: [-92, 22, 4] },
    astern: { pos: [-190, 24, 0], target: [-98, 20, 0] },
    keel: { pos: [-190, 70, 130], target: [-40, 16, 0] },
  },
  // The Tokio Express: 288 m of container ship. "decks" is her stacks to
  // starboard, "bridge" her house and funnel.
  tokio: {
    bow: { pos: [285, 62, 175], target: [6, 20, 0] },
    "bow-port": { pos: [285, 62, -175], target: [6, 20, 0] },
    stern: { pos: [-280, 60, 160], target: [-14, 20, 0] },
    side: { pos: [0, 30, 520], target: [0, 24, 0] },
    "side-port": { pos: [0, 30, -520], target: [0, 24, 0] },
    top: { pos: [0, 480, 12], target: [0, 0, 0] },
    ahead: { pos: [300, 30, 0], target: [90, 22, 0] },
    bridge: { pos: [30, 58, 66], target: [-50, 38, 0] },
    funnel: { pos: [-110, 64, 56], target: [-56, 44, 0] },
    decks: { pos: [70, 44, 84], target: [14, 29, 0] },
    "boat-deck": { pos: [-40, 48, 56], target: [-58, 32, 12] },
    "bow-close": { pos: [186, 34, 64], target: [116, 22, 0] },
    "stern-close": { pos: [-196, 30, 62], target: [-126, 16, 0] },
    astern: { pos: [-250, 28, 0], target: [-136, 20, 0] },
    keel: { pos: [-260, 90, 170], target: [-60, 16, 0] },
  },
  // The $1 Yacht: a 17 m motor yacht, her keel at 0, her flybridge 5.3 m up.
  // "stern-aerial" and "aerial" are her two pictures' angles (ref-01, high
  // off her starboard quarter; ref-00, from above her port bow).
  winterhaven: {
    bow: { pos: [17, 6, 12], target: [1, 2, 0] },
    "bow-port": { pos: [17, 6, -12], target: [1, 2, 0] },
    stern: { pos: [-17, 6, 11], target: [-1, 2, 0] },
    side: { pos: [0, 3, 26], target: [0, 2.4, 0] },
    "side-port": { pos: [0, 3, -26], target: [0, 2.4, 0] },
    top: { pos: [0, 28, 1], target: [0, 0, 0] },
    ahead: { pos: [22, 3, 0], target: [0, 2.4, 0] },
    bridge: { pos: [-7, 8.5, 6], target: [1, 4.6, 0] },
    "bow-close": { pos: [13, 4, 6], target: [6, 2, 0] },
    "stern-close": { pos: [-14, 3.6, 4], target: [-8, 1.8, 0] },
    astern: { pos: [-18, 3, 0], target: [-8, 2, 0] },
    keel: { pos: [-15, -4, 11], target: [-1, 1, 0] },
    "stern-aerial": { pos: [-21, 11.5, 9.5], target: [-1.2, 2.2, 0] },
    aerial: { pos: [12, 23, -17], target: [-0.4, 1.5, 0] },
    "boat-deck": { pos: [-1.9, 7.6, -1.6], target: [1.5, 4.7, 0.1] },
    decks: { pos: [-3, 4, 11], target: [-2, 2.2, 0] },
  },
  // The Ice Cream Ship: 45 m, her cherry 17 m over her keel.
  icecream: {
    bow: { pos: [38, 15, 40], target: [1, 7.5, 0] },
    "bow-port": { pos: [38, 15, -40], target: [1, 7.5, 0] },
    stern: { pos: [-42, 15, 32], target: [-2, 7.5, 0] },
    side: { pos: [0, 9, 60], target: [0, 8.5, 0] },
    "side-port": { pos: [0, 9, -60], target: [0, 8.5, 0] },
    top: { pos: [0, 75, 4], target: [0, 0, 0] },
    decks: { pos: [22, 15, 20], target: [3, 9, 0] },
    "bow-close": { pos: [34, 9, 18], target: [16, 7, 0] },
    "stern-close": { pos: [-32, 12, 13], target: [-16, 8, 0] },
    astern: { pos: [-46, 11, 0], target: [-10, 8, 0] },
  },
  // The steamboat Arabia: 52 m, her chimneys 18 m over her keel. "funnel" is
  // a wheel box, "decks" her foredeck and boilers.
  arabia: {
    bow: { pos: [50, 16, 38], target: [3, 7, 0] },
    "bow-port": { pos: [50, 16, -38], target: [3, 7, 0] },
    stern: { pos: [-48, 15, 34], target: [-4, 7, 0] },
    side: { pos: [0, 9, 66], target: [0, 8.5, 0] },
    "side-port": { pos: [0, 9, -66], target: [0, 8.5, 0] },
    top: { pos: [0, 82, 4], target: [0, 0, 0] },
    bridge: { pos: [18, 19, 13], target: [2, 11, 0] },
    funnel: { pos: [4, 8, 25], target: [-3.2, 6, 0] },
    decks: { pos: [31, 7, 9], target: [14, 4, 0] },
    "boat-deck": { pos: [-30, 14, 16], target: [-14, 7, 0] },
    "bow-close": { pos: [38, 9, 17], target: [18, 5, 0] },
    "stern-close": { pos: [-40, 9, 17], target: [-20, 5, 0] },
    astern: { pos: [-52, 9, 0], target: [-18, 7, 0] },
    keel: { pos: [-46, -9, 32], target: [0, 3, 0] },
  },
  // Blackbeard's ship: 29 m, her masts 33 m over her keel. "funnel" is her
  // black flag, "boat-deck" her stern windows, "decks" her waist and guns.
  revenge: {
    bow: { pos: [38, 14, 30], target: [2, 13, 0] },
    "bow-port": { pos: [38, 14, -30], target: [2, 13, 0] },
    stern: { pos: [-34, 14, 28], target: [-1, 13, 0] },
    side: { pos: [1, 14, 56], target: [1, 14.5, 0] },
    "side-port": { pos: [1, 14, -56], target: [1, 14.5, 0] },
    top: { pos: [0, 74, 4], target: [0, 0, 0] },
    ahead: { pos: [46, 9, 0], target: [6, 13, 0] },
    bridge: { pos: [-20, 17, 11], target: [-3, 9, 0] },
    funnel: { pos: [-6, 34, 13], target: [1, 31, 1] },
    decks: { pos: [6, 12, 15], target: [-1, 6.5, 2] },
    "boat-deck": { pos: [-24, 10, 8], target: [-14, 8, 0] },
    "bow-close": { pos: [23, 8, 13], target: [12, 7, 0] },
    "stern-close": { pos: [-24, 11, 11], target: [-13, 7.5, 0] },
    astern: { pos: [-29, 9, 0], target: [-14, 9, 0] },
    keel: { pos: [-30, -6, 22], target: [-1, 3, 0] },
  },
  // A 160 m motor liner of 1948: white, a raked ice bow, one squat funnel,
  // kingposts fore and aft ("ahead": her bow, the part the crash crushes).
  stockholm: {
    bow: { pos: [180, 40, 116], target: [14, 14, 0] },
    "bow-port": { pos: [180, 40, -116], target: [14, 14, 0] },
    stern: { pos: [-160, 26, 90], target: [-50, 12, 0] },
    side: { pos: [0, 18, 300], target: [0, 17, 0] },
    "side-port": { pos: [0, 18, -300], target: [0, 17, 0] },
    top: { pos: [0, 270, 12], target: [0, 0, 0] },
    bridge: { pos: [62, 32, 40], target: [22, 22, 0] },
    "bow-close": { pos: [112, 22, 44], target: [66, 12, 0] },
    "stern-close": { pos: [-118, 20, 42], target: [-72, 10, 0] },
    astern: { pos: [-124, 18, 0], target: [-78, 12, 0] },
    ahead: { pos: [150, 14, 0], target: [60, 12, 0] },
    "boat-deck": { pos: [40, 32, 40], target: [-6, 20, 6] },
    funnel: { pos: [24, 38, 40], target: [-8, 26, 0] },
    keel: { pos: [-150, 54, 88], target: [-50, 12, 0] },
  },
  // A 300 ft paddlewheel riverboat: five white decks over a low black
  // hull, the wheel at her stern.
  heritage: {
    bow: { pos: [92, 20, 64], target: [4, 9, 0] },
    "bow-port": { pos: [92, 20, -64], target: [4, 9, 0] },
    stern: { pos: [-88, 14, 56], target: [-22, 8, 0] },
    side: { pos: [0, 10, 122], target: [0, 10, 0] },
    top: { pos: [0, 140, 8], target: [0, 0, 0] },
    break: { pos: [5, 14, 122], target: [0, 9, 0] },
    bridge: { pos: [56, 26, 30], target: [20, 17, 0] },
    "bow-close": { pos: [66, 11, 30], target: [36, 7, 0] },
    "stern-close": { pos: [-66, 8, 26], target: [-40, 5, 0] },
    astern: { pos: [-74, 9, 0], target: [-42, 7, 0] },
    "break-close": { pos: [10, 14, 36], target: [-6, 9, 0] },
    "boat-deck": { pos: [-14, 26, 26], target: [-34, 16, 0] },
    funnel: { pos: [34, 28, 24], target: [16, 20, 0] },
    keel: { pos: [-80, 30, 56], target: [-16, 4, 0] },
  },
  // A 160 m tanker: forecastle, the long flat deck, the house and funnel
  // aft.
  asphalt: {
    bow: { pos: [170, 36, 110], target: [10, 12, 0] },
    "bow-port": { pos: [170, 36, -110], target: [10, 12, 0] },
    stern: { pos: [-150, 26, 90], target: [-50, 16, 0] },
    side: { pos: [0, 16, 250], target: [0, 15, 0] },
    top: { pos: [0, 230, 12], target: [0, 0, 0] },
    break: { pos: [5, 26, 240], target: [0, 12, 0] },
    bridge: { pos: [-20, 34, 44], target: [-62, 24, 0] },
    "bow-close": { pos: [112, 20, 44], target: [66, 14, 0] },
    "stern-close": { pos: [-112, 16, 40], target: [-72, 12, 0] },
    astern: { pos: [-125, 26, 0], target: [-76, 18, 0] },
    "break-close": { pos: [10, 24, 50], target: [-8, 14, 0] },
    "boat-deck": { pos: [-36, 30, 30], target: [-64, 22, 0] },
    funnel: { pos: [-40, 40, 40], target: [-70, 28, 0] },
    keel: { pos: [-140, 50, 90], target: [-40, 6, 0] },
    decks: { pos: [40, 30, 30], target: [-2, 14, 0] },
  },

  // A 44 m barquentine: her masts nearly as tall as she is long, the
  // bowsprit and jib-boom 13 m out over her stem. "bridge" is her rig
  // close (the foremast's yards and tops), "boat-deck" her port boats,
  // "astern" her counter's name and star.
  endurance: {
    bow: { pos: [66, 22, 56], target: [2, 15, 0] },
    "bow-port": { pos: [66, 22, -56], target: [2, 15, 0] },
    stern: { pos: [-62, 13, 44], target: [-6, 13, 0] },
    side: { pos: [4, 17, 112], target: [4, 17, 0] },
    "side-port": { pos: [4, 17, -112], target: [4, 17, 0] },
    top: { pos: [4, 120, 6], target: [4, 0, 0] },
    ahead: { pos: [78, 10, 0], target: [10, 15, 0] },
    bridge: { pos: [30, 24, 26], target: [9, 20, 0] },
    "bow-close": { pos: [38, 8, 17], target: [20, 6.8, 0] },
    "stern-close": { pos: [-34, 9.5, 15], target: [-19, 6.5, 0] },
    astern: { pos: [-33, 6.2, 0], target: [-20, 5.6, 0] },
    "boat-deck": { pos: [4, 12, -19], target: [-5, 7.5, -3] },
    funnel: { pos: [9, 15, 13], target: [-3.5, 9, 0] },
    keel: { pos: [-48, 22, 36], target: [-8, 4, 0] },
  },
  // A 440 ft collier: forecastle, bridge house and funnel amidships.
  storstad: {
    bow: { pos: [160, 34, 105], target: [16, 12, 0] },
    "bow-port": { pos: [160, 34, -105], target: [16, 12, 0] },
    stern: { pos: [-140, 16, 80], target: [-46, 9, 0] },
    side: { pos: [0, 16, 260], target: [0, 15, 0] },
    top: { pos: [0, 240, 12], target: [0, 0, 0] },
    break: { pos: [5, 26, 240], target: [0, 12, 0] },
    bridge: { pos: [44, 26, 34], target: [4, 17, 0] },
    "bow-close": { pos: [100, 18, 40], target: [58, 12, 0] },
    "stern-close": { pos: [-104, 12, 36], target: [-64, 7, 0] },
    astern: { pos: [-106, 12, 0], target: [-70, 8, 0] },
    "break-close": { pos: [10, 24, 50], target: [-8, 12, 0] },
    "boat-deck": { pos: [26, 26, 32], target: [0, 16, 6] },
    funnel: { pos: [20, 30, 34], target: [-8, 20, 0] },
    keel: { pos: [-130, 46, 80], target: [-46, 10, 0] },
  },
  // A 558 ft intermediate liner: one funnel, four masts, wells.
  carpathia: {
    bow: { pos: [190, 45, 130], target: [20, 18, 0] },
    stern: { pos: [-170, 18, 95], target: [-60, 12, 0] },
    side: { pos: [0, 22, 330], target: [0, 21, 0] },
    top: { pos: [0, 300, 14], target: [0, 0, 0] },
    break: { pos: [5, 32, 300], target: [0, 16, 0] },
    bridge: { pos: [42, 36, 44], target: [2, 26, 0] },
    "bow-close": { pos: [118, 26, 48], target: [70, 18, 0] },
    "stern-close": { pos: [-128, 14, 44], target: [-80, 8, 0] },
    astern: { pos: [-130, 14, 0], target: [-88, 10, 0] },
    "break-close": { pos: [10, 30, 60], target: [-10, 15, 0] },
    "boat-deck": { pos: [26, 34, 40], target: [-12, 23, 6] },
  },
};

/** The ship named by `?ship=` (the Titanic by default). */
function shipFromUrl(): ShipSpec {
  if (typeof window === "undefined") return titanic;
  const id = new URLSearchParams(window.location.search).get("ship");
  return id === "lusitania"
    ? lusitania
    : id === "fitzgerald"
      ? fitzgerald
      : id === "carpathia"
        ? carpathia
        : id === "britannic"
          ? britannic
          : id === "concordia"
            ? concordia
            : id === "poseidon"
              ? poseidon
              : id === "olympic"
                ? olympic
                : id === "icon"
                  ? icon
                  : id === "legend"
                    ? legend
                    : id === "wonder"
                      ? wonder
                      : id === "normandie"
                        ? normandie
                        : id === "arizona"
                          ? arizona
                          : id === "empress"
                            ? empress
                            : id === "storstad"
                              ? storstad
                              : id === "heritage"
                                ? heritage
                                : id === "asphalt"
                                  ? asphalt
                                  : id === "triumph"
                                    ? triumph
                                    : id === "endurance"
                                      ? endurance
                                      : id === "doria"
                                        ? doria
                                        : id === "stockholm"
                                          ? stockholm
                                          : id === "elizabeth"
                                            ? elizabeth
                                            : id === "mary"
                                              ? mary
                                              : id === "vasa"
                                                ? vasa
                                                : id === "lexington"
                                                  ? lexington
                                                  : id === "felicity"
                                                    ? felicity
                                                    : id === "tokio"
                                                      ? tokio
                                                      : id === "winterhaven"
                                                        ? winterhaven
                                                        : id === "revenge"
                                                          ? revenge
                                                          : id === "arabia"
                                                            ? arabia
                                                            : id === "icecream"
                                                              ? icecream
                                                              : titanic;
}

/** The Carpathia's 1.4 `?paint=` names, as livery ids. */
const PAINT_LIVERY: Record<string, string> = {
  dazzle: "dazzle-1918",
  grey: "grey-1918",
  cunard: "cunard-1912",
};

/**
 * The livery named by `?livery=` (or `?paint=`: the Carpathia's 1.4 names,
 * else a livery id as is, the Britannic's `liner`), null for hers.
 */
function liveryFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search);
  const paint = q.get("paint") ?? "";
  const own = shipFromUrl().liveries?.some((l) => l.id === paint);
  return q.get("livery") ?? PAINT_LIVERY[paint] ?? (own ? paint : null);
}

interface ModelViewerProps {
  hooksRef: RefObject<ShipwreckModelHooks | null>;
}

export default function ModelViewer({ hooksRef }: ModelViewerProps) {
  const [view, setView] = useState<Required3>(DEFAULT_VIEW);
  const [spec] = useState(shipFromUrl);
  const [livery, setLivery] = useState(liveryFromUrl);
  const info = useRef<ModelInfo>({
    ready: false,
    calls: 0,
    triangles: 0,
    modelTriangles: 0,
    buildMs: 0,
  });

  useEffect(() => {
    hooksRef.current = {
      setModelView: ({ livery: next, ...v }) => {
        info.current.ready = false;
        if (next !== undefined) setLivery(next);
        setView((old) => ({ ...old, ...v }));
      },
      getModelInfo: () => ({ ...info.current }),
    };
    return () => {
      hooksRef.current = null;
    };
  }, [hooksRef]);

  const onInfo = useCallback((patch: Partial<ModelInfo>) => {
    Object.assign(info.current, patch);
  }, []);

  const isNight = view.stage === "night";
  return (
    <div
      data-testid="shipwreck-model"
      // safe-area-ok: a full-bleed stage for checking the model, no controls
      className={`fixed inset-0 ${isNight ? "bg-[#04060b]" : "bg-[#cfd5dc]"}`}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 30, near: 1, far: 4000, position: [215, 58, 190] }}
        gl={{ antialias: true }}
      >
        <Stage view={view} spec={spec} livery={livery} onInfo={onInfo} />
      </Canvas>
    </div>
  );
}

interface StageProps {
  view: Required3;
  spec: ShipSpec;
  livery: string | null;
  onInfo(patch: Partial<ModelInfo>): void;
}

function Stage({ view, spec, livery, onInfo }: StageProps) {
  const get = useThree((s) => s.get);
  const controls = useRef<OrbitControlsImpl>(null);
  const handles = useRef<TitanicHandles | null>(null);
  const frames = useRef(0);
  const isNight = view.stage === "night";
  const isThumb = view.stage === "thumb";

  // A reflection map made in code (nothing downloaded).
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = isNight ? 0.05 : isThumb ? 0.9 : 0.7;
    const sky = isThumb ? thumbSky() : null;
    scene.background = sky ?? new Color(isNight ? 0x04060b : 0xcfd5dc);
    return () => {
      env.dispose();
      sky?.dispose();
      pmrem.dispose();
    };
  }, [get, isNight, isThumb]);

  useEffect(() => {
    const { camera } = get();
    // The presets frame the Titanic; some are reframed for other ships.
    // The Icon class shares one shape, so one set of frames.
    const own = isIconClass(spec.id) ? "icon" : spec.id;
    const c =
      view.look ?? SHIP_CAMERAS[own]?.[view.camera] ?? CAMERAS[view.camera];
    camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
    controls.current?.target.set(c.target[0], c.target[1], c.target[2]);
    controls.current?.update();
    camera.lookAt(new Vector3(c.target[0], c.target[1], c.target[2]));
  }, [get, view.camera, view.look, spec]);

  const apply = useCallback(
    (h: TitanicHandles) => {
      h.setPower(view.power);
      h.setFlicker(view.flicker);
      // Her emergency lights (the Concordia's) at night, as after her
      // blackout.
      h.setEmergency(view.stage === "night" ? 1 : 0);
      // Rolled about her length through 20 m over the keel (keel up at
      // 180: the hull in the air over the turned-over decks).
      const roll = (view.roll * Math.PI) / 180;
      h.root.rotation.x = roll;
      h.root.position.y = 20 * (1 - Math.cos(roll));
      h.root.position.z = -20 * Math.sin(roll);
      if (h.bend && h.recipe.hinge)
        applyBowBend(h.bend, view.bowBend, h.recipe.hinge);
      if (h.breakX !== null) {
        // Drawn apart for checking: hinged at the keel, the stern lifted.
        poseHalf(h.bow, h.breakX, -0.1, 4);
        poseHalf(h.stern, h.breakX, -0.3, -4);
      }
    },
    [view.power, view.flicker, view.bowBend, view.stage, view.roll]
  );

  // The Concordia's rock in her side (the scene shows it from the strike;
  // here always, whole ship only).
  const rock = useRef<Mesh | null>(null);
  const onReady = useCallback(
    (h: TitanicHandles) => {
      handles.current = h;
      frames.current = 0;
      apply(h);
      if (rock.current) {
        rock.current.removeFromParent();
        disposeRockMesh(rock.current);
        rock.current = null;
      }
      if (h.recipe.rock && h.breakX === null) {
        rock.current = createRockMesh(h.recipe.rock);
        h.whole.add(rock.current);
      }
    },
    [apply]
  );

  useEffect(() => {
    if (handles.current) apply(handles.current);
  }, [apply]);

  // Her picture: the camera fitted to the built ship, once she is drawn.
  const fitted = useRef<TitanicHandles | null>(null);
  useFrame(({ camera, scene }) => {
    const h = handles.current;
    if (view.camera !== "thumb" || !h || fitted.current === h) return;
    if (frames.current < 2) return;
    fitted.current = h;
    const far = fitThumbCamera(
      camera as PerspectiveCamera,
      h.root,
      spec.draught
    );
    controls.current?.target.copy(far.target);
    controls.current?.update();
    scene.fog = new Fog(THUMB_SKY.horizon, far.distance * 1.6, 3600);
  });

  useEffect(() => {
    const { info } = get().gl;
    info.autoReset = false;
    return () => {
      info.autoReset = true;
    };
  }, [get]);

  // Counts accumulate over every pass of a frame (bloom included) and are
  // read and reset before the next one.
  useFrame(({ gl }) => {
    frames.current += 1;
    onInfo({
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      livery: handles.current?.livery ?? null,
      liveryMs: handles.current?.stats.liveryMs ?? 0,
      // Ready once the model built for this view has drawn a few frames.
      ...(isBuiltFor(handles.current, view) && frames.current > 3
        ? { ready: true }
        : {}),
    });
    gl.info.reset();
  });

  return (
    <>
      <OrbitControls ref={controls} makeDefault enableDamping={false} />
      {isNight ? (
        <>
          <ambientLight intensity={0.12} color={0x8899bb} />
          <directionalLight
            position={[-200, 300, 300]}
            intensity={0.18}
            color={0xaabbdd}
          />
        </>
      ) : (
        <>
          <hemisphereLight args={[0xffffff, 0x8a8f96, 1.1]} />
          <directionalLight
            position={isThumb ? [200, 260, 330] : [260, 380, 300]}
            intensity={isThumb ? 3.2 : 2.4}
          />
        </>
      )}
      {isThumb && (
        <mesh position={[0, spec.draught, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9000, 9000]} />
          <meshBasicMaterial color={THUMB_SEA} toneMapped={false} />
        </mesh>
      )}
      <TitanicModel
        spec={spec}
        breakX={view.breakX}
        quality={view.quality}
        livery={livery}
        onReady={(h) => {
          onInfo({
            modelTriangles: modelTriangles(h),
            buildMs: Math.round(h.stats.buildMs),
            ship: h.recipe.spec.id,
          });
          onReady(h);
        }}
      />
      {isNight && (
        <EffectComposer multisampling={4}>
          <Bloom
            luminanceThreshold={1}
            luminanceSmoothing={0.2}
            intensity={1.3}
            mipmapBlur
          />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </>
  );
}

function isBuiltFor(h: TitanicHandles | null, view: Required3): boolean {
  return h !== null && h.breakX === view.breakX && h.quality === view.quality;
}

/** Turns a half about the keel at the break, and slides it along. */
function poseHalf(
  group: TitanicHandles["bow"],
  breakX: number,
  angle: number,
  shift: number
): void {
  const pivot = new Vector3(breakX, 0, 0);
  group.rotation.set(0, 0, angle);
  const turned = pivot.clone().negate().applyEuler(group.rotation);
  group.position
    .copy(pivot)
    .add(turned)
    .add(new Vector3(shift, 0, 0));
}

function modelTriangles(h: TitanicHandles): number {
  let n = 0;
  // Visible only: a livery's hidden parts (another funnel) are not drawn.
  h.root.traverseVisible((o) => {
    const m = o as unknown as {
      isMesh?: boolean;
      isInstancedMesh?: boolean;
      count?: number;
      geometry?: {
        index: { count: number } | null;
        attributes: { position: { count: number } };
      };
    };
    if (!m.isMesh || !m.geometry) return;
    const tris =
      (m.geometry.index
        ? m.geometry.index.count
        : m.geometry.attributes.position.count) / 3;
    n += m.isInstancedMesh ? tris * (m.count ?? 0) : tris;
  });
  return n;
}
