import { wharfFaceY } from "../moored";
import { bowOf } from "../ram/bow";
import { ramDamage } from "../ram/energy";
import { ramTargetAt } from "../ram/openings";
import type { RammerSpec } from "../ram/types";
import { KNOT_MS } from "../sim/constants";
import { LEX_EXPLOSION } from "./lexington";
import {
  lakeDepthFor,
  leakScaleFor,
  leaksEverywhere,
  scaledLeak,
  strippedRooms,
} from "./quarry";
import { snagFor, snagPath, snagRiver, treeScale } from "./snag";
import { sandbarFloor, sandbarFor, sandbarPath } from "./sandbar";
import { whatIfOpenings } from "../sim/run";
import { sectionAt, buildHull } from "../sim/geometry";
import {
  hullOpenings,
  storyIdOf,
  type BulkheadDoor,
  type Compartment,
  type DeckOpening,
  type HoseSpec,
  type Opening,
  type ScriptedEvent,
  type ShipSpec,
  type TorpedoSpec,
} from "./types";

/**
 * Any ship in any wreck (1.14): `crossover(host, story)` is the host ship
 * (her hull, rooms, mass, paint, model, decks, portholes and doors) put
 * into another ship's story (its sea, place, time, weather and what opened
 * the hull). The story's damage is moved onto her by where it was along
 * the hull (the same share of her length from midships), the same side,
 * and the same height measured from her waterline (under water: as a
 * share of her draught; above it: of her freeboard). Areas stay as they
 * were (a torpedo's hole is the same size in any ship); only the $1
 * Yacht's leaks, and her lake, grow to fit a guest (`quarry.ts`). From
 * there the sim is the same physics as every ship's: she may sink faster, slower or
 * not at all.
 *
 * Rules a story carries that were fitted to its own ship (a wreck's rest
 * on the floor, the Poseidon's box flood, the Fitzgerald's stern roll)
 * stay with that ship: a crossover's wreck keeps the pose it lands in.
 */
export function crossover(host: ShipSpec, story: ShipSpec): ShipSpec {
  if (host.id === story.id) return host;
  const map = mapper(host, story);
  const boxed = host.superstructure.map((b, k) =>
    b.id ? b : { ...b, id: `box-${k + 1}` }
  );
  // Her spaces as built (the Lexington's bulkheads to her hangar deck):
  // her own wreck's opened decks were her own story's.
  const withBoxes: ShipSpec = {
    ...host,
    compartments: host.compartmentsIntact ?? host.compartments,
    superstructure: boxed,
  };
  const moveOpening = (o: Opening): Opening =>
    map.opening(o, withBoxes.superstructure);

  // The grounding strips first (a storm's real run names some of them by
  // identity: `whatIfRealIds`).
  const shoalMap = new Map<Opening, Opening>();
  for (const o of story.shoalOpenings ?? []) shoalMap.set(o, moveOpening(o));
  // A mine's hole goes into her main room there (a What if offers only
  // main rooms, and her real spot must be one: `mineOpenings`).
  // Her crew's flooding of her own magazines (the Lexington's flood
  // valves) is hers: another ship's magazines are not there.
  const realNight = story.realNight
    .filter((o) => o.from !== "flood")
    .map(
      (o) =>
        shoalMap.get(o) ??
        (story.cause === "mine"
          ? map.opening(o, withBoxes.superstructure, true)
          : moveOpening(o))
    );

  // The $1 Yacht's lake: deeper for a longer guest, and her leaks grow
  // with the guest's skin (both stated rules: `quarry.ts`).
  // (So is the Ice Cream Ship's hot day: any ship in it goes soggy all
  // over, in a sea that fits her.)
  const isLeaky = story.cause === "leaky" || story.cause === "melt";
  // The sandbar (the Queen Anne's Revenge's): the same bar, as shallow for
  // her as it was for the story's ship, and her seams by her skin.
  const bar = story.sandbar ? sandbarFor(host, story.sandbar) : undefined;
  // The snag (the Arabia's): the river as deep for her and the tree as big,
  // so its hole grows with the trunk; her own watertight walls count.
  const snag = story.snag ? snagFor(host, story.snag) : undefined;
  const trunk = snag ? (treeScale(snag) / treeScale(story.snag!)) ** 2 : 1;
  const opensAll = isLeaky || bar !== undefined;
  const leakScale = opensAll ? leakScaleFor(host, story) : 1;
  const gash = story.gash
    ? {
        ...scaledLeak(story.gash, snag ? trunk : leakScale),
        zLow: map.z(story.gash.zLow),
        zHigh: map.z(story.gash.zHigh),
      }
    : undefined;

  const spec: ShipSpec = {
    ...withBoxes,
    compartments: isLeaky
      ? strippedRooms(withBoxes.compartments)
      : withBoxes.compartments,
    story: storyIdOf(story),
    // The story's sea, place and time.
    seaDepthM: isLeaky
      ? lakeDepthFor(host, story)
      : (bar?.floorM ?? snag?.floorM ?? story.seaDepthM),
    sandbar: bar,
    snag,
    clockStartS: story.clockStartS,
    // The story's time-lapse (the Carnival Triumph's days adrift): hers
    // only in her own story.
    clockLapse: story.clockLapse,
    // The story's lapse physics (the Andrea Doria's eleven hours run on
    // her clock): hers only in her own story, the story's in hers.
    lapsePhysics: story.lapsePhysics,
    // Her clock names the story's dates (the Endurance's weeks).
    clockDate: story.clockDate,
    cause: story.cause,
    // Her people (the Queen Mary's soldiers) are her load, not her
    // story's: hers in every story, nobody else's in hers.
    troops: host.troops,
    realNight:
      opensAll && gash
        ? leaksEverywhere(
            withBoxes,
            realNight.map((o) => scaledLeak(o, leakScale)),
            gash
          )
        : snag
          ? realNight.map((o) => scaledLeak(o, trunk))
          : realNight,
    scripted: scriptedFor(host, story),
    sceneBoats: undefined,
    preRollS: story.preRollS,
    timelineTail: story.timelineTail,
    waterDensity: story.waterDensity,
    storm: story.storm,
    // Moored (the Thalia Street Wharf): the shore line is the wharf face,
    // moved out or in so it stays beside her side (`wharfFaceY`).
    seabed: bar
      ? sandbarFloor(bar)
      : snag
        ? snagRiver(snag)
        : story.seabed
          ? seabedFor(host, story)
          : undefined,
    shelter: story.shelter,
    descentTimeScale: story.descentTimeScale,
    pivotDrag: story.pivotDrag,
    scriptedFromFirstHit: story.scriptedFromFirstHit,
    // (The sandbar's lean is a rule fitted to its own ship.)
    aground: bar ? undefined : story.aground,
    agroundTimeScale: story.agroundTimeScale,
    capsizeTimeScale: story.capsizeTimeScale,
    rideOut: story.rideOut,
    endS: story.endS,
    // The fire at Pier 88 (R19): the story's hoses pour onto her own top
    // decks at rates scaled by their area; the sea cocks (a What if) move
    // as any opening does; her hours on the mud keep the slow step.
    hoses: story.hoses ? hosesFor(withBoxes, story) : undefined,
    // Moored at the story's pier or wharf (Pier 88, the Thalia Street
    // Wharf): she is held beside it as the story's ship was; her own
    // mooring stays with her own story.
    moored: story.moored,
    seaCocks: story.seaCocks ? story.seaCocks.map(moveOpening) : undefined,
    // So does a guest as small as the Queen Anne's Revenge at a wharf: she
    // rocks a hair for hours on the floor, and small steps would take
    // minutes to work out.
    slowOnFloor:
      story.slowOnFloor ?? (host.sandbar && story.moored ? true : undefined),
    boxWaterAtSide:
      host.boxWaterAtSide || story.boxWaterAtSide ? true : undefined,
    // Air caught in her (physics, stated leaks by kind): her own rules,
    // else the story's (the wave's: a hull turned over floats on it).
    trappedAir: isLeaky ? undefined : (host.trappedAir ?? story.trappedAir),
    shoalOpenings: story.shoalOpenings
      ? story.shoalOpenings.map((o) => shoalMap.get(o)!)
      : undefined,
    // Her own deck openings (a laker's hatches) and the story's topside
    // damage (broken vents, a split), lifted onto her deck.
    deckOpenings: deckOpeningsFor(host, story, map),
    // Her own doors, less the tears of her own wreck (the Britannic's
    // mine tore her bulkheads): a story's tears were its own ship's, so
    // neither comes along (the mine's hole alone is moved onto her).
    // The Arizona's open doors (a Sunday morning in harbour, R5) were her
    // own morning's: in any other story they are shut, so none come.
    // Her own leaking timber bulkheads (the Endurance's) come with her,
    // less her own story's coffer-dam (`shrink`, a time in her story).
    doors: host.bomb
      ? undefined
      : host.doors
          ?.filter((d) => d.kind !== "damage")
          .map((d) => (d.shrink ? withoutShrink(d) : d)),
    // The story's pumps' times (the Endurance's: steam up, fires drawn);
    // her own pumps' rate.
    pumpsOn: story.pumpsOn,
    // The story's ice (the Endurance's): the same pace and release, her
    // heave by her draught over the story ship's (R7).
    iceGrip: story.iceGrip
      ? {
          releaseT: story.iceGrip.releaseT,
          sternHold: story.iceGrip.sternHold
            ? {
                ...story.iceGrip.sternHold,
                x: (story.iceGrip.sternHold.x / story.lbp) * host.lbp,
                z: (story.iceGrip.sternHold.z / story.draught) * host.draught,
              }
            : undefined,
          pace: story.iceGrip.pace.map(
            ([c, heave, roll, pitch]) =>
              [c, (heave * host.draught) / story.draught, roll, pitch] as const
          ),
        }
      : undefined,
    // Weight taken off (the Endurance's boats, stores, mast): her own
    // story's gear, in no other story; the story's ship's is not hers.
    cargoOff: undefined,
    // The air raid (the Arizona's): the big bomb strikes her at the same
    // share of her length, the near misses beside her the same way; she
    // has no magazines of her own (only her real spot blows up: the
    // blast's holes, moved as every opening is).
    bomb: story.bomb
      ? {
          ...story.bomb,
          hitX: map.x(story.bomb.hitX),
          spot: map.compartmentId(story.bomb.spot),
          magazines: [],
          nearMisses: story.bomb.nearMisses.map((n) => ({
            ...n,
            x: map.x(n.x),
          })),
        }
      : undefined,
    // The airstrike (the Lexington's): the story's times and What-if data;
    // its openings (each tagged `from`) are moved with `realNight`, its
    // blasts come as the story's scripted explosions. Her own torn
    // bulkheads stay hers (`doors`, above): another ship's bulkheads were
    // not where the blasts tore hers, so the blasts' damage in another
    // ship is only the one hull opening the story names (moved as every
    // opening is).
    airstrike: story.airstrike,
    // The tow (the Felicity Ace's): the What if "Calm seas on the tow"
    // leaves out the openings tagged "sea" (moved with `realNight`) and
    // keeps the tow on to the story's shelter; her own tow is hers.
    calmTow: story.calmTow,
    headway: bar
      ? { startMs: bar.speedMs, path: sandbarPath(bar), ploughs: true }
      : snag
        ? { startMs: snag.speedMs, path: snagPath(snag) }
        : story.headway
          ? headwayFor(story.headway, map)
          : undefined,
    heel: story.heel ? heelFor(host, story, map) : undefined,
    gash,
    blackout: story.blackout
      ? {
          ...story.blackout,
          compartmentId: map.compartmentId(story.blackout.compartmentId),
        }
      : hostBlackout(host),
    torpedo: story.torpedo ? torpedoFor(story.torpedo, map) : undefined,
    // What struck the story's ship strikes her at the same share of her
    // length, on the same side (its holes are moved the same way); when
    // she is that ship, the story's ship strikes her (R9).
    rammer: rammerFor(host, story, map),
    wave: story.wave
      ? {
          ...story.wave,
          spots: story.wave.spots.map((s) => ({
            ...s,
            openings: s.openings.map(moveOpening),
          })),
          // Fitted to the Poseidon's own boxes (a rule): hers alone.
          boxFlood: undefined,
          // The Queen Mary's blow (physics) comes along as it is: the sim
          // strikes min(L, her LBP) of her side, so a short ship takes a
          // shorter front.
          blow: story.wave.blow,
        }
      : undefined,
    // Her wreck keeps the pose it lands in (no survey to lay it over); a
    // wave's keeps the wave's keel-up rules (a hull turned over stays
    // over: `wave.ts`, the keel-under rule).
    wreck:
      story.cause === "wave" && story.wreck
        ? story.wreck
        : { restDeg: 0, minListDeg: 360 },
    wreckParts: undefined,
  };
  // A torpedo story without its own hits (the Lusitania's 1.1 rule reads
  // her bunkers): one torpedo of the same size where hers struck.
  if (story.cause === "torpedo" && !story.torpedo)
    spec.torpedo = lusitaniaStyleTorpedo(story, map);
  if (spec.torpedo) spec.realNight = torpedoRealNight(spec, spec.torpedo);
  return spec;
}

/** A leaking bulkhead without its own story's caulking. */
function withoutShrink(d: BulkheadDoor): BulkheadDoor {
  const { shrink: _shrink, ...rest } = d;
  void _shrink;
  return rest;
}

/**
 * Her own blackout in another ship's story: its water rule (and list rule)
 * only. A blackout at a time (`atT`, the Carnival Triumph's fire) is her
 * own story's, so it stays there.
 */
function hostBlackout(host: ShipSpec): ShipSpec["blackout"] {
  const own = host.blackout;
  if (!own || own.atT === undefined) return own;
  const { atT: _atT, ...rest } = own;
  void _atT;
  return rest;
}

/**
 * The story's floor for her: as it is, but at a wharf (`story.moored`) the
 * shore line (the wharf face) moves by the difference of the two ships'
 * half-beams, so the wharf stands beside her own side as it stood beside
 * the story's ship's (the scene's `pierLayout` reads `wharfFaceY` too).
 */
function seabedFor(
  host: ShipSpec,
  story: ShipSpec
): NonNullable<ShipSpec["seabed"]> {
  const sb = story.seabed!;
  const was = wharfFaceY(story);
  const now = wharfFaceY({ beam: host.beam, moored: story.moored });
  if (was === null || now === null || now === was) return sb;
  const dy = now - was;
  return { ...sb, shore: sb.shore.map(([x, y]) => [x, y + dy] as const) };
}

/**
 * The story's rammer on her: moved by share of her length. When she is
 * the story's rammer (the Storstad in the Empress's night, her default
 * story: spec R9 of the Empress), she cannot strike herself, so the blow
 * swaps: the story's ship strikes her, with the same course, angle and
 * speed, her bow's tip and crush worked out by the ram model for that blow
 * (she as stopped as the story's ship was, and pinned by the story's
 * wharf when it has one).
 */
function rammerFor(
  host: ShipSpec,
  story: ShipSpec,
  map: Mapper
): RammerSpec | undefined {
  const r = story.rammer;
  if (!r) return undefined;
  const hitX = map.x(r.hitX);
  if (r.kind !== host.id) return { ...r, hitX };
  const bow = bowOf(story);
  // Moored at the story's wharf, she is pinned there as its ship was.
  const damage = ramDamage(
    bow,
    ramTargetAt(
      host,
      hitX,
      story.headway?.startMs ?? 0,
      story.moored !== undefined
    ),
    { speedMs: r.speedKn * KNOT_MS, angleDeg: r.angleDeg }
  );
  return {
    ...r,
    kind: story.id,
    hitX,
    bowXM: bow.stemX,
    crushM: damage.crushM,
    approachM: damage.approachM,
  };
}

/** A box's deck area (m²): its length by its breadth (her deck's there,
 *  or its own `halfBreadthM` if narrower), summed along it. */
function boxArea(
  spec: ShipSpec,
  hb: (x: number) => number,
  b: ShipSpec["superstructure"][number]
): number {
  const n = Math.max(2, Math.ceil((b.toX - b.fromX) / 3));
  let area = 0;
  for (let k = 0; k < n; k += 1) {
    const x = b.fromX + ((b.toX - b.fromX) * (k + 0.5)) / n;
    area += 2 * Math.min(hb(x), b.halfBreadthM ?? Infinity);
  }
  return (area * (b.toX - b.fromX)) / n;
}

/**
 * The story's hoses on her (R19): each into her superstructure boxes (her
 * decks over the hull, every tier: the fire burns over them), its rate
 * scaled by their deck area against the story ship's burning boxes' (the
 * firefighters pour by what burns), its side and times kept (the
 * fireboats' two thirds to port). Only her boxes with an id take water
 * (exported for its test).
 */
export function hosesFor(host: ShipSpec, story: ShipSpec): HoseSpec[] {
  const hb = (spec: ShipSpec) => {
    const hull = buildHull(spec);
    return (x: number) => {
      const s = sectionAt(hull, x).hb;
      return s[s.length - 1];
    };
  };
  const hostHb = hb(host);
  const storyHb = hb(story);
  // Only her named boxes (`crossover` names every box first; a box with no
  // id here could not be poured into, and `hosesOf` matches boxes by id):
  // none named, no hoses.
  const mine = host.superstructure.filter(
    (b): b is typeof b & { id: string } =>
      typeof b.id === "string" && b.id !== ""
  );
  if (mine.length === 0) return [];
  const myArea = mine.reduce((a, b) => a + boxArea(host, hostHb, b), 0);
  const ids = mine.map((b) => b.id);
  return (story.hoses ?? []).map((h) => {
    const theirs = story.superstructure.filter((b) =>
      h.into.includes(b.id ?? "")
    );
    const area = theirs.reduce((a, b) => a + boxArea(story, storyHb, b), 0);
    return {
      ...h,
      into: ids,
      m3s: area > 0 ? (h.m3s * myArea) / area : h.m3s,
    };
  });
}

/** Moves story positions onto the host. */
interface Mapper {
  x(x: number): number;
  y(y: number): number;
  z(z: number): number;
  /** A story compartment's middle (story x). */
  storyMid(id: string): number;
  /** The host compartment where a story compartment's middle lands. */
  compartmentId(id: string): string;
  /** The host compartment holding x (a wing on `side` first). */
  compartmentAt(
    x: number,
    side?: "port" | "starboard",
    mainOnly?: boolean
  ): Compartment;
  /** `mainOnly`: into her main room there, never a wing. */
  opening(
    o: Opening,
    boxes: ShipSpec["superstructure"],
    mainOnly?: boolean
  ): Opening;
}

function mapper(host: ShipSpec, story: ShipSpec): Mapper {
  const fx = host.lbp / story.lbp;
  const fy = host.beam / story.beam;
  const x = (v: number) => v * fx;
  const y = (v: number) => v * fy;
  const z = (v: number) => {
    if (v <= story.draught) return (v / story.draught) * host.draught;
    const free = (v - story.draught) / Math.max(1, story.depth - story.draught);
    return host.draught + free * (host.depth - host.draught);
  };
  const comps = host.compartments;
  const compartmentAt = (
    at: number,
    side?: "port" | "starboard",
    mainOnly = false
  ): Compartment => {
    const lo = comps[0].fromX;
    const hi = comps[comps.length - 1].toX;
    const v = Math.min(hi - 0.01, Math.max(lo + 0.01, at));
    const inside = comps.filter((c) => c.fromX <= v && v < c.toX);
    const wing =
      !mainOnly && side ? inside.find((c) => c.span?.side === side) : undefined;
    const main =
      inside.find((c) => !c.span) ??
      inside.find((c) => c.span?.side === "centre");
    const found = wing ?? main ?? inside[0];
    if (found) return found;
    // Between rooms (a gap in her list): the nearest.
    return comps
      .slice()
      .sort(
        (a, b) =>
          Math.abs((a.fromX + a.toX) / 2 - v) -
          Math.abs((b.fromX + b.toX) / 2 - v)
      )[0];
  };
  const storyComp = (id: string) => story.compartments.find((c) => c.id === id);
  const compartmentId = (id: string) => {
    const c = storyComp(id);
    if (!c) return host.compartments[0].id;
    return compartmentAt(x((c.fromX + c.toX) / 2)).id;
  };
  const opening = (
    o: Opening,
    boxes: ShipSpec["superstructure"],
    mainOnly = false
  ): Opening => {
    const sBox = story.superstructure.find((b) => b.id === o.compartmentId);
    const hx = x(o.x);
    if (sBox) {
      // A smashed window or door in a deckhouse: the same share up its
      // side in her house there.
      const base = sBox.baseZ ?? story.sheerZ((sBox.fromX + sBox.toX) / 2);
      const share = (v: number) =>
        Math.min(1, Math.max(0, (v - base) / Math.max(0.1, sBox.topZ - base)));
      const hBox = boxAt(boxes, hx, share((o.zLow + o.zHigh) / 2), host);
      const hBase = hBox.baseZ ?? host.sheerZ((hBox.fromX + hBox.toX) / 2);
      const hz = (v: number) => hBase + share(v) * (hBox.topZ - hBase);
      return {
        ...o,
        compartmentId: hBox.id!,
        x: Math.min(hBox.toX - 0.5, Math.max(hBox.fromX + 0.5, hx)),
        zLow: hz(o.zLow),
        zHigh: hz(o.zHigh),
      };
    }
    const c = compartmentAt(hx, o.side, mainOnly);
    return {
      ...o,
      compartmentId: c.id,
      x: Math.min(c.toX - 0.5, Math.max(c.fromX + 0.5, hx)),
      zLow: z(o.zLow),
      zHigh: z(o.zHigh),
    };
  };
  const storyMid = (id: string) => {
    const c = storyComp(id);
    return c ? (c.fromX + c.toX) / 2 : 0;
  };
  return { x, y, z, storyMid, compartmentId, compartmentAt, opening };
}

/** Her deckhouse box at x whose height range best holds `share` (0..1 of
 *  the story box's height): with stacked tiers, the one at that height. */
function boxAt(
  boxes: ShipSpec["superstructure"],
  x: number,
  share: number,
  host: ShipSpec
): ShipSpec["superstructure"][number] {
  const over = boxes.filter((b) => b.fromX <= x && x <= b.toX);
  const pool = over.length > 0 ? over : boxes;
  const lo = Math.min(
    ...pool.map((b) => b.baseZ ?? host.sheerZ((b.fromX + b.toX) / 2))
  );
  const hi = Math.max(...pool.map((b) => b.topZ));
  const want = lo + share * (hi - lo);
  const dist = (b: ShipSpec["superstructure"][number]) => {
    const base = b.baseZ ?? host.sheerZ((b.fromX + b.toX) / 2);
    const dz = want < base ? base - want : want > b.topZ ? want - b.topZ : 0;
    const dx = x < b.fromX ? b.fromX - x : x > b.toX ? x - b.toX : 0;
    return dz + dx;
  };
  return pool.slice().sort((a, b) => dist(a) - dist(b))[0];
}

/**
 * The story's rockets, radio calls and explosions at their own times, and
 * her own lifeboats lowered over the story's boat-lowering time (spread
 * as hers were). A story with no boats lowered (the storm, the wave, the
 * Hawke crash) lowers none of hers. Her boats are her `crossoverBoats`
 * when she has them (the Olympic, whose own story lowered none).
 */
function scriptedFor(host: ShipSpec, story: ShipSpec): ScriptedEvent[] {
  const isBoat = (e: ScriptedEvent) => e.kind === "boat-lowered";
  const storyBoats = story.scripted.filter(isBoat);
  const hostBoats = (host.crossoverBoats ?? host.scripted).filter(isBoat);
  // The Lexington's last blast, "three extremely heavy explosions" as she
  // went down [SHR], is hers at her own sinking's time: another ship in
  // her story sinks (or floats) by her own physics, so she does not get it.
  const out = story.scripted.filter(
    (e) =>
      !isBoat(e) &&
      !(
        story.id === "lexington" &&
        host.id !== "lexington" &&
        e.kind === "explosion" &&
        e.index === LEX_EXPLOSION.sinking
      )
  );
  if (storyBoats.length > 0 && hostBoats.length > 0) {
    const s0 = storyBoats[0].t;
    const s1 = storyBoats[storyBoats.length - 1].t;
    const h0 = hostBoats[0].t;
    const h1 = hostBoats[hostBoats.length - 1].t;
    for (const e of hostBoats) {
      const u = h1 > h0 ? (e.t - h0) / (h1 - h0) : 0;
      out.push({ ...e, t: Math.round(s0 + u * (s1 - s0)) });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

function deckOpeningsFor(
  host: ShipSpec,
  story: ShipSpec,
  map: Mapper
): DeckOpening[] | undefined {
  const own = host.deckOpenings ?? [];
  const damage = (story.deckOpenings ?? [])
    .filter((d) => d.kind === "vent" || d.kind === "split")
    .map((d): DeckOpening => {
      const hx = map.x(d.x);
      const lip = d.z - story.sheerZ(d.x);
      return {
        ...d,
        id: `story-${d.id}`,
        compartmentId: map.compartmentAt(hx).id,
        x: hx,
        y: map.y(d.y),
        z: host.sheerZ(hx) + lip,
      };
    });
  const all = [...own, ...damage];
  return all.length > 0 ? all : undefined;
}

function headwayFor(
  h: NonNullable<ShipSpec["headway"]>,
  map: Mapper
): NonNullable<ShipSpec["headway"]> {
  return {
    ...h,
    ram: h.ram ? { ...h.ram, fromX: map.x(h.ram.fromX) } : undefined,
    pathWhenOpen: h.pathWhenOpen
      ? [...new Set(h.pathWhenOpen.map(map.compartmentId))]
      : undefined,
  };
}

/** Her side above the water (m²) and its centre's height over the
 *  waterline (m): the wind's area and lever, from her own data. */
function windage(spec: ShipSpec): { area: number; height: number } {
  let area = 0;
  let moment = 0;
  const st = spec.stations;
  for (let i = 1; i < st.length; i++) {
    const dx = st[i].x - st[i - 1].x;
    const h =
      (spec.sheerZ(st[i].x) + spec.sheerZ(st[i - 1].x)) / 2 - spec.draught;
    if (h <= 0) continue;
    area += h * dx;
    moment += h * dx * (h / 2);
  }
  for (const b of spec.superstructure) {
    const base = b.baseZ ?? spec.sheerZ((b.fromX + b.toX) / 2);
    const h = b.topZ - base;
    const a = h * (b.toX - b.fromX);
    area += a;
    moment += a * (base - spec.draught + h / 2);
  }
  return { area, height: area > 0 ? moment / area : 0 };
}

function heelFor(
  host: ShipSpec,
  story: ShipSpec,
  map: Mapper
): NonNullable<ShipSpec["heel"]> {
  const h = story.heel!;
  const out: NonNullable<ShipSpec["heel"]> = {};
  if (h.wind) {
    const mine = windage(host);
    const theirs = windage(story);
    // A story ship under sail (the Vasa's): her sails' share of the wind is
    // hers alone. Another ship in her story sets no sails, so only the
    // hull's share (her side and castles) is scaled to hers, at the hull
    // share's own lever; the gusts and the heeled-sail power come along.
    const sails = h.wind.sails;
    const hullArea = sails ? h.wind.areaM2 - sails.areaM2 : h.wind.areaM2;
    const hullLever = sails
      ? (h.wind.areaM2 * h.wind.leverM - sails.areaM2 * sails.leverM) / hullArea
      : h.wind.leverM;
    const { sails: _sails, ...rest } = h.wind;
    void _sails;
    out.wind = {
      ...rest,
      areaM2: Math.round(hullArea * (mine.area / theirs.area)),
      // The lever is from the middle of the side under water.
      leverM:
        hullLever +
        (mine.height + host.draught / 2) -
        (theirs.height + story.draught / 2),
    };
  }
  if (h.rock)
    out.rock = {
      ...h.rock,
      x: map.x(h.rock.x),
      y: map.y(h.rock.y),
      z: map.z(h.rock.z),
    };
  // Weight moved across her: to the same share of her beam; a story's
  // list weight (`perDisplacement`, the Carnival Triumph's bilge water)
  // scaled by her displacement, so she lists about as much. The story's
  // crew levelling their own ship (`ownList`, the Lexington's oil) moves
  // nothing in another: her list is her own physics.
  if (h.muster && !h.muster.ownList)
    out.muster = {
      ...h.muster,
      y: map.y(h.muster.y),
      massT: h.muster.perDisplacement
        ? h.muster.massT * (host.displacementT / story.displacementT)
        : h.muster.massT,
    };
  return out;
}

/** The story's torpedoes on her: the same side, hole, order and times, each
 *  at the same share of her length (a spot is her main room there). */
function torpedoFor(t: TorpedoSpec, map: Mapper): TorpedoSpec {
  const hitX: Record<string, number> = {};
  const used = new Set<string>();
  const spotFor = (id: string, x: number) => {
    let c = map.compartmentAt(x, undefined, true);
    // Two hits in one room of a shorter ship: the next room along.
    if (used.has(c.id)) c = nextMain(map, c, x) ?? c;
    used.add(c.id);
    hitX[c.id] = Math.min(c.toX - 0.5, Math.max(c.fromX + 0.5, x));
    return c.id;
  };
  const xOf = (id: string) => map.x(t.hitX?.[id] ?? map.storyMid(id));
  const realSpots: string[] = [];
  let finisher: TorpedoSpec["finisher"];
  for (const id of t.realSpots) {
    if (id === "finisher") continue;
    realSpots.push(spotFor(id, xOf(id)));
  }
  if (t.finisher) {
    const fx = xOf(t.finisher.spotId);
    const id = spotFor(t.finisher.spotId, fx);
    finisher = { spotId: id, t: t.finisher.t };
    if (t.realSpots.includes("finisher")) realSpots.push("finisher");
  }
  return {
    ...t,
    hole: { ...t.hole, zLow: map.z(t.hole.zLow), zHigh: map.z(t.hole.zHigh) },
    hitX,
    finisher,
    realSpots,
  };
}

/** The main room next to `c`, toward x's side of its middle first. */
function nextMain(map: Mapper, c: Compartment, x: number) {
  const fwdFirst = x >= (c.fromX + c.toX) / 2;
  for (const fwd of fwdFirst ? [true, false] : [false, true]) {
    const n = map.compartmentAt(
      fwd ? c.toX + 0.5 : c.fromX - 0.5,
      undefined,
      true
    );
    if (n.id !== c.id) return n;
  }
  return null;
}

/** The Lusitania's afternoon as one torpedo of her total hole where hers
 *  struck (the 1.1 rule reads her own bunkers, so it cannot move). */
function lusitaniaStyleTorpedo(story: ShipSpec, map: Mapper): TorpedoSpec {
  const first = story.realNight.filter((o) => (o.t ?? 0) <= 0);
  const all = story.realNight;
  const xs = all.map((o) => o.x);
  const x = map.x(first.length > 0 ? first[0].x : (xs[0] ?? 0));
  const spot = map.compartmentAt(x, undefined, true);
  return {
    side: all[0]?.side ?? "starboard",
    order: "aft-first",
    staggerS: 3,
    hole: {
      areaM2: all.reduce((a, o) => a + o.areaM2, 0),
      zLow: map.z(Math.min(...all.map((o) => o.zLow))),
      zHigh: map.z(Math.max(...all.map((o) => o.zHigh))),
      lengthM: Math.max(6, (Math.max(...xs) - Math.min(...xs)) * 1.2),
    },
    hitX: {
      [spot.id]: Math.min(spot.toX - 0.5, Math.max(spot.fromX + 0.5, x)),
    },
    realSpots: [spot.id],
  };
}

function torpedoRealNight(spec: ShipSpec, t: TorpedoSpec): Opening[] {
  return hullOpenings(whatIfOpenings(spec, t.realSpots));
}
