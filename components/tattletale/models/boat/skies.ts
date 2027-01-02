import type { Sky } from "../../engine/weather";

/**
 * Six evenings at sea. It begins as one long gold dusk and gets darker, and
 * livelier, the harder Gran looks: gold, rose, the blue hour and its mist, a
 * wind, a sky full of stars with a sea that answers, and a storm a long way
 * off. Looks only, like Gran's own weather.
 */
export const BOAT_SKIES: readonly Sky[] = [
  // Gold: the sun sits on the sea, behind the deckchairs.
  {
    top: "#3f4f86",
    mid: "#c77f79",
    low: "#ffc163",
    sky: "#a8788a",
    key: "#ffc890",
    haze: "#d99a7c",
    far: 0.032,
    mist: 0,
    stars: 0.05,
    moon: [0.604, 0.428, 0.034, 1],
    cloud: 0.34,
    race: 0.3,
    aurora: 0,
    storm: 0,
    wish: 0,
    snow: 0,
    fall: 0,
    flake: 1,
    wind: 0.12,
  },
  // Rose, and the first stars. Half of the sun is left.
  {
    top: "#2b2f6b",
    mid: "#a3588a",
    low: "#ff8f74",
    sky: "#835b92",
    key: "#ffac9c",
    haze: "#a9668a",
    far: 0.034,
    mist: 0,
    stars: 0.35,
    moon: [0.607, 0.4, 0.038, 0.85],
    cloud: 0.5,
    race: 0.5,
    aurora: 0,
    storm: 0,
    wish: 0,
    snow: 0,
    fall: 0,
    flake: 1,
    wind: 0.24,
  },
  // The blue hour: mist on the water, and the lighthouse feeling about in it.
  {
    top: "#1c2d5a",
    mid: "#4f6f9c",
    low: "#a9b4c4",
    sky: "#5b7397",
    key: "#a9bcd6",
    haze: "#8097b0",
    far: 0.1,
    mist: 0.85,
    stars: 0.3,
    moon: [0.6, 0.446, 0.024, 0.6],
    cloud: 0.25,
    race: 0.3,
    aurora: 0,
    storm: 0,
    wish: 0,
    snow: 0,
    fall: 0,
    flake: 1,
    wind: 0.16,
  },
  // Wind: clouds like torn felt, white horses, and spray at the bow.
  {
    top: "#141b45",
    mid: "#4a4685",
    low: "#c98a9e",
    sky: "#535592",
    key: "#c3a9cf",
    haze: "#6a5f95",
    far: 0.045,
    mist: 0.1,
    stars: 0.45,
    moon: [0.598, 0.462, 0.028, 0.9],
    cloud: 0.66,
    race: 2.4,
    aurora: 0,
    storm: 0,
    wish: 0,
    snow: 0,
    fall: 1,
    flake: 1,
    wind: 0.72,
  },
  // Every star there is, and the sea lights up where it breaks.
  {
    top: "#050a26",
    mid: "#122a5e",
    low: "#2f6a86",
    sky: "#2c527e",
    key: "#9fc4e2",
    haze: "#24507a",
    far: 0.034,
    mist: 0,
    stars: 1,
    moon: [0.6, 0.47, 0.03, 1],
    cloud: 0.05,
    race: 0.2,
    aurora: 0,
    storm: 0,
    wish: 1,
    snow: 0,
    fall: 0,
    flake: 1,
    wind: 0.38,
  },
  // A great friendly storm, hull down over the edge of the world.
  {
    top: "#0a0e24",
    mid: "#2b3560",
    low: "#77809a",
    sky: "#414d78",
    key: "#a3adc8",
    haze: "#4a5780",
    far: 0.06,
    mist: 0.3,
    stars: 0,
    moon: [0.6, 0.462, 0.026, 0.3],
    cloud: 0.95,
    race: 3,
    aurora: 0,
    storm: 1,
    wish: 0,
    snow: 0,
    fall: 1.6,
    flake: 1,
    wind: 1,
  },
];

/** What only a sea has. */
export interface Sea {
  deep: string;
  light: string;
  /** Under the crest, where the light comes through. */
  glass: string;
  foam: string;
  /** How high it runs. */
  high: number;
  /** How much of the disc in the sky is sun, and not moon. */
  sun: number;
  /** What the undersides of the clouds are lit with. */
  blush: string;
  spray: number;
  rain: number;
  /** It glows where it breaks. */
  spark: number;
  beam: number;
}

export const SEAS: readonly Sea[] = [
  {
    deep: "#1b4778",
    light: "#4a90b0",
    glass: "#86c6cc",
    foam: "#ffe6cc",
    high: 0.5,
    sun: 1,
    blush: "#ffae5c",
    spray: 0,
    rain: 0,
    spark: 0,
    beam: 0.25,
  },
  {
    deep: "#23406a",
    light: "#5c7c9e",
    glass: "#9f9ab4",
    foam: "#ffdcd0",
    high: 0.66,
    sun: 1,
    blush: "#ff8a78",
    spray: 0,
    rain: 0,
    spark: 0,
    beam: 0.5,
  },
  {
    deep: "#24496a",
    light: "#5d88a0",
    glass: "#8db4bc",
    foam: "#e6eef0",
    high: 0.5,
    sun: 0,
    blush: "#b9c2d6",
    spray: 0,
    rain: 0,
    spark: 0,
    beam: 1,
  },
  {
    deep: "#182c58",
    light: "#3f6490",
    glass: "#6f9ab4",
    foam: "#f0e6ee",
    high: 0.95,
    sun: 0,
    blush: "#e09aa8",
    spray: 0.6,
    rain: 0,
    spark: 0,
    beam: 0.7,
  },
  {
    deep: "#0a1e44",
    light: "#1f5478",
    glass: "#3aa8a8",
    foam: "#a8f0e0",
    high: 0.8,
    sun: 0,
    blush: "#4f7fa4",
    spray: 0.15,
    rain: 0,
    spark: 1,
    beam: 0.6,
  },
  {
    deep: "#14284c",
    light: "#3d6484",
    glass: "#6fa0aa",
    foam: "#eef2f4",
    high: 1.3,
    sun: 0,
    blush: "#8f98b4",
    spray: 1,
    rain: 1,
    spark: 0,
    beam: 0.8,
  },
];
