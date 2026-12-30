import {
  loopingNoise,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { BedState } from "./cues";

/** Each bed's loudest level, each under 0.2; the output stays under 0.3
 *  with the loudest cues on top (see the gain tests). */
export const BED_LEVEL = {
  sea: 0.05,
  hum: 0.03,
  night: 0.01,
  steam: 0.06,
  rumble: 0.08,
  engines: 0.04,
  wind: 0.05,
  wash: 0.03,
  fire: 0.07,
  hose: 0.035,
} as const;
/** Steam is ducked from this speed up so it never drowns the rest. */
export const STEAM_DUCK_SPEED = 10;
export const STEAM_DUCKED = 0.35;
/** The Carpathia's steady breeze on the open sea (0..1 of the wind bed). */
export const BREEZE = 0.3;
/** The quiet wind over the Endurance's pack ice (0..1 of the wind bed). */
export const ICE_BREEZE = 0.4;
/** The Vasa's breeze (as the ice's), up to this at a gust's height. */
export const VASA_GUST_BREEZE = 0.9;
/** The Vasa's wind bed (0..1) with a gust's share `gust` (0..1) over it. */
export function vasaBreeze(gust: number): number {
  const g = Math.min(1, Math.max(0, gust));
  return ICE_BREEZE + (VASA_GUST_BREEZE - ICE_BREEZE) * g;
}
/** The sea's lapping under the pack ice: only in the leads. */
export const ICE_SEA = 0.25;

/** The $1 Yacht's still lake: only a little lapping, no sea. */
export const LAKE_LAP = 0.2;
/** The Missouri slides by: more than a lake, less than a sea. */
export const RIVER_LAP = 0.55;

/** How much louder than the storm's deck wash the water inside her is at a metre (1 = the same). */
export const WET_WASH = 1.5;

/** Target level of each bed for a state (pure, so it is testable). */
export function bedTargets(s: BedState, on: boolean) {
  if (!on)
    return {
      sea: 0,
      hum: 0,
      night: 0,
      steam: 0,
      rumble: 0,
      engines: 0,
      wind: 0,
      wash: 0,
      fire: 0,
      hose: 0,
    };
  const above = s.underwater ? 0 : 1;
  // The Lusitania's afternoon: engines turning (fading with her steam)
  // instead of the Titanic's hum and cold night tone.
  const storm = s.ship === "fitzgerald";
  // The Britannic's morning is a day bed too: engines turning, a calm sea.
  const morning = s.ship === "britannic";
  // The Carpathia's open Atlantic: a deeper swell, a fresh breeze, no wash.
  const ocean = s.ship === "carpathia";
  // The Olympic's afternoon in the Solent: a day bed, her engines stopped
  // after the Hawke's blow (they follow her way, as the Britannic's).
  // (The Arabia's river too: her fires out and her wheels still at once.)
  const solent = s.ship === "olympic" || s.ship === "arabia";
  // The Carnival Triumph's days adrift: a day bed, her engines following
  // her power (gone after the fire), never the Titanic's cold night tone.
  // (The Felicity Ace's two weeks: the same.)
  const adrift = s.ship === "triumph" || s.ship === "felicity";
  // The Endurance's days in the ice: a day bed too (her polar spring).
  const ice = s.ship === "endurance";
  // The Queen Mary's winter gale: a day bed, the storm's wind and breaking
  // seas, her engines turning (she steamed on through it).
  const gale = s.ship === "mary" || s.ship === "tokio";
  // The Vasa's afternoon in Stockholm harbour: a day bed, a light breeze,
  // no engines (she sailed).
  // (And the Queen Anne's Revenge's evening at the inlet.)
  const sail = s.ship === "vasa" || s.ship === "revenge";
  // The Lexington's Coral Sea: a day bed (the trade wind's breeze), her
  // engines following her way (stopped at 3:12 PM), her fire's roar.
  const carrier = s.ship === "lexington";
  // The $1 Yacht's quarry lake: a day bed, still water, no engines.
  // (The Ice Cream Ship's hot afternoon: as quiet.)
  const lake = s.ship === "winterhaven" || s.ship === "icecream";
  const day =
    s.ship === "lusitania" ||
    storm ||
    morning ||
    ocean ||
    solent ||
    adrift ||
    ice ||
    gale ||
    sail ||
    lake ||
    carrier;
  // The Britannic's engines follow her way (off at the stop, back as she
  // gets under way again), still gated by her power.
  const p2 =
    s.power * s.power * (morning || solent || carrier ? (s.way ?? 1) : 1);
  const wind = storm || gale ? (s.wind ?? 0) : 0;
  // (The Vasa's breeze swells with each gust: `wind` is the gust's share.)
  const breeze =
    ocean || carrier
      ? BREEZE
      : ice
        ? ICE_BREEZE
        : sail
          ? vasaBreeze(s.wind ?? 0)
          : wind;
  return {
    // The storm's breaking seas are a little louder than a calm sea; the
    // ice's sea laps only in its leads, and a lake hardly at all.
    sea:
      BED_LEVEL.sea *
      above *
      (1 + 0.2 * wind + (ocean ? 0.2 : 0)) *
      (ice ? ICE_SEA : lake ? LAKE_LAP : s.ship === "arabia" ? RIVER_LAP : 1),
    // (A ship with no engines, `sails`: no machinery under the story.)
    hum: day || s.sails ? 0 : BED_LEVEL.hum * above * p2,
    night: day ? 0 : BED_LEVEL.night,
    // Her engines are a lower thrum, a little under the liners'.
    // (In the ice her fires were banked: no engines.)
    engines:
      day && !ice && !sail && !lake && !s.sails
        ? BED_LEVEL.engines *
          above *
          p2 *
          (storm ? 0.75 : morning || ocean ? 0.85 : 1)
        : 0,
    // The wind howls with the sea; the deck washes as she lays over.
    wind: BED_LEVEL.wind * above * breeze,
    // (Inside her, the water nearby too: `wet`.)
    wash:
      BED_LEVEL.wash *
      above *
      (wind * (0.4 + 0.6 * s.strain) + WET_WASH * (s.wet ?? 0)),
    steam:
      BED_LEVEL.steam *
      (s.steam ? 1 : 0) *
      above *
      (s.speed > STEAM_DUCK_SPEED ? STEAM_DUCKED : 1),
    rumble: BED_LEVEL.rumble * (s.underwater ? 1 : 0),
    // The fire at Pier 88 and its hoses (the night's beds stay under them).
    fire: BED_LEVEL.fire * above * (s.fire ?? 0),
    hose: BED_LEVEL.hose * above * (s.hose ?? 0),
  };
}

export interface Beds {
  apply(s: BedState, on: boolean): void;
  dispose(): void;
}

/** The held sounds: built once per engine, only their gains move. */
export function createBeds(engine: VoiceEngine): Beds {
  const { ctx, bus } = engine;
  const nodes: AudioNode[] = [];
  const stoppers: AudioScheduledSourceNode[] = [];

  function level(): GainNode {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(bus);
    nodes.push(g);
    return g;
  }
  function filtered(
    src: AudioNode,
    type: BiquadFilterType,
    freq: number,
    q: number,
    out: GainNode
  ) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f).connect(out);
    nodes.push(src, f);
  }

  // Calm sea: brown noise that swells slowly, like lapping.
  const sea = level();
  const seaSwell = ctx.createGain();
  seaSwell.gain.value = 0.6;
  seaSwell.connect(sea);
  nodes.push(seaSwell);
  const seaSrc = loopingNoise(ctx, engine.brown);
  const seaFilter = ctx.createBiquadFilter();
  seaFilter.type = "lowpass";
  seaFilter.frequency.value = 420;
  seaFilter.Q.value = 0.7;
  seaSrc.connect(seaFilter).connect(seaSwell);
  nodes.push(seaSrc, seaFilter);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.4;
  lfo.connect(lfoDepth).connect(seaSwell.gain);
  nodes.push(lfo, lfoDepth);
  lfo.start();
  stoppers.push(seaSrc, lfo);

  // The machinery's hum: two low sines a little apart.
  const hum = level();
  for (const freq of [48, 96.6]) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(hum);
    osc.start();
    nodes.push(osc);
    stoppers.push(osc);
  }

  // A cold, quiet night tone.
  const night = level();
  for (const freq of [174.6, 175.4]) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(night);
    osc.start();
    nodes.push(osc);
    stoppers.push(osc);
  }

  // Steam roar.
  const steam = level();
  const steamSrc = loopingNoise(ctx, engine.white);
  filtered(steamSrc, "bandpass", 1100, 0.5, steam);
  stoppers.push(steamSrc);

  // Her engines (afternoon): a low throb, a slow beat of turning screws.
  const engines = level();
  const engSwell = ctx.createGain();
  engSwell.gain.value = 0.7;
  engSwell.connect(engines);
  nodes.push(engSwell);
  const engFilter = ctx.createBiquadFilter();
  engFilter.type = "lowpass";
  engFilter.frequency.value = 160;
  engFilter.connect(engSwell);
  nodes.push(engFilter);
  for (const freq of [38, 57.4]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    osc.connect(engFilter);
    osc.start();
    nodes.push(osc);
    stoppers.push(osc);
  }
  const beat = ctx.createOscillator();
  beat.frequency.value = 1.9;
  const beatDepth = ctx.createGain();
  beatDepth.gain.value = 0.3;
  beat.connect(beatDepth).connect(engSwell.gain);
  beat.start();
  nodes.push(beat, beatDepth);
  stoppers.push(beat);

  // The storm's wind: a howl whose pitch climbs with its strength.
  const wind = level();
  const windSrc = loopingNoise(ctx, engine.white);
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 400;
  windFilter.Q.value = 1.4;
  const windGust = ctx.createGain();
  windGust.gain.value = 0.75;
  windSrc.connect(windFilter).connect(windGust).connect(wind);
  nodes.push(windSrc, windFilter, windGust);
  const gust = ctx.createOscillator();
  gust.frequency.value = 0.17;
  const gustDepth = ctx.createGain();
  gustDepth.gain.value = 0.25;
  gust.connect(gustDepth).connect(windGust.gain);
  gust.start();
  nodes.push(gust, gustDepth);
  stoppers.push(windSrc, gust);

  // Water washing along her deck: a slow swell of mid noise.
  const wash = level();
  const washSwell = ctx.createGain();
  washSwell.gain.value = 0.6;
  washSwell.connect(wash);
  nodes.push(washSwell);
  const washSrc = loopingNoise(ctx, engine.brown);
  filtered(washSrc, "lowpass", 700, 0.6, washSwell);
  const washLfo = ctx.createOscillator();
  washLfo.frequency.value = 0.22;
  const washDepth = ctx.createGain();
  washDepth.gain.value = 0.4;
  washLfo.connect(washDepth).connect(washSwell.gain);
  washLfo.start();
  nodes.push(washLfo, washDepth);
  stoppers.push(washSrc, washLfo);

  // Under water: a muffled low rumble.
  const rumble = level();
  const rumbleSrc = loopingNoise(ctx, engine.brown);
  filtered(rumbleSrc, "lowpass", 110, 0.9, rumble);
  stoppers.push(rumbleSrc);

  // The fire: a low roar (brown noise) and a crackle (bright noise whose
  // loudness jumps about with a slow random noise on its gain).
  const fire = level();
  const roarSrc = loopingNoise(ctx, engine.brown);
  filtered(roarSrc, "lowpass", 650, 0.7, fire);
  const crackle = ctx.createGain();
  crackle.gain.value = 0;
  crackle.connect(fire);
  nodes.push(crackle);
  const crackSrc = loopingNoise(ctx, engine.white);
  filtered(crackSrc, "highpass", 2600, 0.8, crackle);
  const jumpSrc = loopingNoise(ctx, engine.white);
  const jumpFilter = ctx.createBiquadFilter();
  jumpFilter.type = "lowpass";
  jumpFilter.frequency.value = 18;
  const jumpDepth = ctx.createGain();
  jumpDepth.gain.value = 2.2;
  jumpSrc.connect(jumpFilter).connect(jumpDepth).connect(crackle.gain);
  nodes.push(jumpSrc, jumpFilter, jumpDepth);
  stoppers.push(roarSrc, crackSrc, jumpSrc);

  // The hoses: a steady rush of water.
  const hose = level();
  const hoseSrc = loopingNoise(ctx, engine.white);
  filtered(hoseSrc, "bandpass", 1500, 0.7, hose);
  stoppers.push(hoseSrc);

  const gains = {
    sea,
    hum,
    night,
    steam,
    rumble,
    engines,
    wind,
    wash,
    fire,
    hose,
  };
  let last = "";

  return {
    apply(s, on) {
      const t = bedTargets(s, on);
      // Only touch the graph when a level moved enough to matter.
      const key = `${t.sea.toFixed(3)}|${t.hum.toFixed(3)}|${t.steam.toFixed(3)}|${t.rumble.toFixed(3)}|${t.night.toFixed(3)}|${t.engines.toFixed(3)}|${t.wind.toFixed(3)}|${t.wash.toFixed(3)}|${t.fire.toFixed(3)}|${t.hose.toFixed(3)}`;
      if (key === last) return;
      last = key;
      const now = ctx.currentTime;
      gains.sea.gain.setTargetAtTime(t.sea, now, 0.8);
      gains.hum.gain.setTargetAtTime(t.hum, now, 0.6);
      gains.night.gain.setTargetAtTime(t.night, now, 1);
      gains.steam.gain.setTargetAtTime(t.steam, now, 0.5);
      gains.rumble.gain.setTargetAtTime(t.rumble, now, 1);
      gains.engines.gain.setTargetAtTime(t.engines, now, 0.6);
      gains.wind.gain.setTargetAtTime(t.wind, now, 0.8);
      gains.wash.gain.setTargetAtTime(t.wash, now, 0.8);
      gains.fire.gain.setTargetAtTime(t.fire, now, 1);
      gains.hose.gain.setTargetAtTime(t.hose, now, 0.6);
      // The howl climbs in pitch as the wind rises.
      const blow =
        s.ship === "carpathia"
          ? BREEZE
          : s.ship === "endurance"
            ? ICE_BREEZE
            : s.ship === "vasa" || s.ship === "revenge"
              ? vasaBreeze(s.wind ?? 0)
              : (s.wind ?? 0);
      windFilter.frequency.setTargetAtTime(350 + 650 * blow, now, 0.8);
      // The open Atlantic's swell is deeper and slower than a calm sea's.
      const deep = s.ship === "carpathia";
      seaFilter.frequency.setTargetAtTime(deep ? 260 : 420, now, 0.8);
      lfo.frequency.setTargetAtTime(deep ? 0.07 : 0.13, now, 0.8);
    },
    dispose() {
      for (const src of stoppers) {
        try {
          src.stop();
        } catch {
          /* already stopped */
        }
      }
      for (const n of nodes) n.disconnect();
    },
  };
}
