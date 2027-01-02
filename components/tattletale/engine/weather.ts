import { Color, Vector2, Vector4, type IUniform } from "three";

/**
 * The night outside: one for each of Gran's, and wilder as they get harder, so
 * the sky says how deep in you are. Looks only. It never helps or hinders
 * anybody, and nothing in it flashes: the storm is a long way off.
 */

export interface Sky {
  top: string;
  mid: string;
  low: string;
  /** Light from all of the sky, and from the moon. */
  sky: string;
  key: string;
  /** What far things fade into, and how soon. */
  haze: string;
  far: number;
  /** Mist lying in the garden. */
  mist: number;
  stars: number;
  /** The moon: where (in the sky's own 0 to 1), how big, and how bright. */
  moon: readonly [number, number, number, number];
  /** How much cloud, and how fast it goes. */
  cloud: number;
  race: number;
  aurora: number;
  storm: number;
  /** Shooting stars. */
  wish: number;
  /** Snow: how much of it, how fast down, how big. */
  snow: number;
  fall: number;
  flake: number;
  wind: number;
}

export const SKIES: readonly Sky[] = [
  // Soft snow, coming straight down.
  {
    top: "#0a1938",
    mid: "#1f3c70",
    low: "#5d7cae",
    sky: "#3a5488",
    key: "#8ea6d8",
    haze: "#44608f",
    far: 0.05,
    mist: 0,
    stars: 0.25,
    moon: [0.398, 0.548, 0.026, 0.55],
    cloud: 0.42,
    race: 0.25,
    aurora: 0,
    storm: 0,
    wish: 0,
    snow: 0.7,
    fall: 0.5,
    flake: 1.15,
    wind: 0.1,
  },
  // As clear as glass, and a moon as big as a house.
  {
    top: "#060d28",
    mid: "#143768",
    low: "#4f86b4",
    sky: "#31508a",
    key: "#b4ccf2",
    haze: "#3b6796",
    far: 0.026,
    mist: 0,
    stars: 1,
    moon: [0.4, 0.552, 0.07, 1],
    cloud: 0.06,
    race: 0.15,
    aurora: 0,
    storm: 0,
    wish: 1,
    snow: 0.05,
    fall: 0.28,
    flake: 0.7,
    wind: 0.06,
  },
  // Fog, and lamps in it.
  {
    top: "#1a2b3e",
    mid: "#3b5567",
    low: "#8aa0a6",
    sky: "#4a6273",
    key: "#7f95a4",
    haze: "#6f8890",
    far: 0.17,
    mist: 1,
    stars: 0,
    moon: [0.4, 0.552, 0.034, 0.34],
    cloud: 0.3,
    race: 0.2,
    aurora: 0,
    storm: 0,
    wish: 0,
    snow: 0.14,
    fall: 0.32,
    flake: 0.85,
    wind: 0.08,
  },
  // Wind: the clouds race, and the snow goes sideways.
  {
    top: "#0b1436",
    mid: "#2c437e",
    low: "#8089b4",
    sky: "#3f548c",
    key: "#a2b0dc",
    haze: "#5e6c9c",
    far: 0.055,
    mist: 0.18,
    stars: 0.5,
    moon: [0.4, 0.552, 0.036, 0.9],
    cloud: 0.5,
    race: 2.6,
    aurora: 0,
    storm: 0,
    wish: 0,
    snow: 0.75,
    fall: 1,
    flake: 0.85,
    wind: 0.8,
  },
  // Northern lights.
  {
    top: "#040a1e",
    mid: "#0b2746",
    low: "#2a6678",
    sky: "#2c6076",
    key: "#8fd0c4",
    haze: "#27566c",
    far: 0.04,
    mist: 0,
    stars: 0.9,
    moon: [0.33, 0.62, 0.014, 0.6],
    cloud: 0.05,
    race: 0.2,
    aurora: 1,
    storm: 0,
    wish: 0.5,
    snow: 0.14,
    fall: 0.3,
    flake: 0.75,
    wind: 0.22,
  },
  // A great friendly storm, over the hills and far away.
  {
    top: "#0a0e24",
    mid: "#2a3158",
    low: "#6d6a92",
    sky: "#3a4570",
    key: "#8b95c2",
    haze: "#4c5079",
    far: 0.07,
    mist: 0.25,
    stars: 0,
    moon: [0.4, 0.552, 0.03, 0.25],
    cloud: 0.86,
    race: 3.2,
    aurora: 0,
    storm: 1,
    wish: 0,
    snow: 1,
    fall: 1.5,
    flake: 1,
    wind: 1,
  },
];

const HUES = ["top", "mid", "low", "sky", "key", "haze"] as const;
const LEVELS = [
  "far",
  "mist",
  "stars",
  "cloud",
  "race",
  "aurora",
  "storm",
  "wish",
  "snow",
  "fall",
  "flake",
  "wind",
] as const;
type Hue = (typeof HUES)[number];
type Level = (typeof LEVELS)[number];

const skyOf = (skies: readonly Sky[], n: number): Sky =>
  skies[Math.max(0, Math.min(skies.length - 1, Math.round(n) - 1))];

const hue = new Color();

/** The weather just now, and on its way to what it will be. */
export class Weather {
  private to: Sky;
  private readonly hues = {} as Record<Hue, Color>;
  readonly is = {} as Record<Level, number>;
  private readonly moon = new Vector4();
  /** Less of everything that moves. */
  isCalm = false;
  /** Seconds to the next flicker behind the hills, or shooting star. */
  private next = 5;
  private since = 99;
  /** It changed at once, just now. */
  isNew = true;
  private pile = 0;
  /** A lamp on a windy night is never quite steady. */
  flicker = 1;
  readonly uniforms: Record<string, IUniform> = {
    uTop: { value: null },
    uMid: { value: null },
    uLow: { value: null },
    uOutSky: { value: new Color() },
    uOutKey: { value: new Color() },
    uHaze: { value: null },
    uFar: { value: 0 },
    uMist: { value: 0 },
    uStars: { value: 0 },
    uMoon: { value: this.moon },
    uCloud: { value: 0 },
    /** How far the clouds, and what blows over the snow, have gone. */
    uDrift: { value: 0 },
    uAurora: { value: 0 },
    /** How bright the sky is lit from behind, and where. */
    uFlash: { value: 0 },
    uFlashAt: { value: new Vector2(0.62, 0.5) },
    /** A shooting star: how far it has gone (0 to 1), and from where. */
    uWish: { value: new Vector4(-1, 0.55, 0.6, 1) },
    uSnow: { value: 0 },
    uFlake: { value: 1 },
    uDown: { value: 0 },
    uAcross: { value: 0 },
    uWind: { value: 0 },
    /** Time for what sways, on twos like everybody else. */
    uTwos: { value: 0 },
    uNight: { value: 0 },
    /** How much has fallen since she began to count. */
    uPile: { value: 0 },
  };

  constructor(
    private readonly skies: readonly Sky[] = SKIES,
    public night = 1
  ) {
    this.to = skyOf(skies, night);
    for (const h of HUES) this.hues[h] = new Color(this.to[h]);
    for (const l of LEVELS) this.is[l] = this.to[l];
    this.moon.set(...this.to.moon);
    const { uniforms: u, hues } = this;
    u.uTop.value = hues.top;
    u.uMid.value = hues.mid;
    u.uLow.value = hues.low;
    u.uHaze.value = hues.haze;
  }

  /** The weather of that night, by and by; or now. */
  set(n: number, isNow = false): void {
    const to = skyOf(this.skies, n);
    this.night = n;
    this.isNew = isNow;
    if (to === this.to) return;
    this.to = to;
    this.next = 2.5;
    if (!isNow) return;
    for (const h of HUES) this.hues[h].set(to[h]);
    for (const l of LEVELS) this.is[l] = to[l];
    this.moon.set(...to.moon);
  }

  /** The garden starts out fresh every round, and is deep by the end of it. */
  fell(much: number): void {
    this.pile = much;
  }

  step(time: number, dt: number, twos: number): void {
    const { to, is, hues, moon, uniforms: u } = this;
    const k = 1 - Math.exp(-dt * 1.9);
    for (const h of HUES) hues[h].lerp(hue.set(to[h]), k);
    for (const l of LEVELS) is[l] += (to[l] - is[l]) * k;
    moon.x += (to.moon[0] - moon.x) * k;
    moon.y += (to.moon[1] - moon.y) * k;
    moon.z += (to.moon[2] - moon.z) * k;
    moon.w += (to.moon[3] - moon.w) * k;
    const less = this.isCalm ? 0.3 : 1;
    const wind = is.wind * less;
    u.uNight.value = time;
    u.uTwos.value = Math.floor(time * twos) / twos;
    u.uWind.value = wind;
    u.uDrift.value += dt * is.race * less;
    u.uDown.value += dt * is.fall * (this.isCalm ? 0.5 : 1);
    u.uAcross.value += dt * wind * 3.4;
    u.uFar.value = is.far;
    u.uMist.value = is.mist;
    u.uStars.value = is.stars;
    u.uCloud.value = is.cloud;
    u.uAurora.value = is.aurora;
    u.uSnow.value = is.snow;
    u.uFlake.value = is.flake;
    u.uPile.value += (this.pile - u.uPile.value) * k;

    // Now and then, and slowly: a swell of light and a long fade, once.
    this.since += dt;
    this.next -= dt;
    const isStorm = is.storm > 0.5;
    if (this.next <= 0) {
      this.next = (isStorm ? 9 : 12) + Math.random() * 8;
      if (!this.isCalm && (isStorm || Math.random() < is.wish)) {
        this.since = 0;
        u.uFlashAt.value.set(0.36 + Math.random() * 0.3, 0.44);
        u.uWish.value.set(
          0,
          0.36 + Math.random() * 0.26,
          0.6 + Math.random() * 0.06,
          Math.random() < 0.5 ? -1 : 1
        );
      }
    }
    const s = this.since;
    const swell = s < 0.16 ? s / 0.16 : Math.exp(-(s - 0.16) * 2.1);
    u.uFlash.value = isStorm && s < 6 ? swell * is.storm : 0;
    u.uWish.value.x = !isStorm && s < 1.1 ? s / 1.1 : -1;
    const flash = u.uFlash.value as number;
    (u.uOutSky.value as Color)
      .copy(hues.sky)
      .multiplyScalar(0.62)
      .add(hue.set("#8f9ad0").multiplyScalar(flash * 0.4));
    (u.uOutKey.value as Color).copy(hues.key).multiplyScalar(0.4);
    this.flicker =
      1 -
      wind * 0.05 * (0.5 + 0.5 * Math.sin(time * 9.1) * Math.sin(time * 2.3));
  }
}
