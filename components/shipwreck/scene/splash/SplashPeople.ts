import type { Object3D, PerspectiveCamera } from "three";
import { boatSeats, type BoatSeat } from "@/lib/shipwreck/people/boatPeople";
import {
  CRAFT_SIZE,
  craftAt,
  createSplashState,
  SPLASH_SEEN_S,
  splashPersonAt,
  splashPlanSteps,
  type CraftKind,
  type CraftState,
  type SplashPlan,
} from "@/lib/shipwreck/people/splash";
import {
  rescueClockS,
  rescuersFor,
  type RescueTime,
} from "@/lib/shipwreck/people/rescue";
import type { PlaybackState } from "@/lib/shipwreck/playback";
import { getShip } from "@/lib/shipwreck/ships";
import { runEndT } from "@/lib/shipwreck/story";
import { storyIdOf, type ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { recipeFor } from "../../model/shipModel";
import type { ShipRecipe } from "../../model/titanicRecipe";
import { createCrewPerson, type CrewDraw } from "../crewMesh";
import { HIP } from "../figureMesh";
import type { SceneRuntime } from "../runtime";
import { CRAFT_HIP_M, CraftDraw, createCraftMaterial } from "./craftMesh";
import { splashShapeOf } from "./shipShape";
import { SplashDraw } from "./splashMesh";
import { surroundingsOf } from "./surroundings";

/**
 * The people who come off her into the water, drawn (design 2026-12-25,
 * "People in the water"): who, where and when is
 * `lib/shipwreck/people/splash.ts`. They are added to the lifeboats' own
 * two draws; the splashes and the boats that fetch them are one draw each.
 */

/** Everybody the plan is made for; the low tier leaves some out. */
const PEOPLE = 54;
const CRAFTS = 9;
/** Everybody jumps (1.80): a crowd, and boats enough for all of them. */
const EVERYONE = 170;
const EVERYONE_CRAFTS = 26;
/** ... and with a big ship coming for them (1.84), per tier. */
const CROWD = { high: 520, medium: 440, low: 300 } as const;
/** The most who jump off a small ship, for each metre of her (1.86). */
const MOST_PER_M = 3;
/** Working it out takes this much of a frame (ms). */
const PLAN_MS = 5;
/** Those boats come with this many aboard, to leave room. */
const EVERYONE_CREW = 2;
/** Plain-sized this near, and this much bigger from far off, so the falls
 *  can be seen from the usual view of a whole liner. */
const EYE = { near: 55, most: 2.5 } as const;
/** Not drawn further off than this (m). */
const FAR_M = 1500;
/** No light of its own at night but the boats' lanterns and torches. */
const NIGHT_LIGHT = 0.4;

export function eyeScale(d: number): number {
  return Math.max(1, Math.min(EYE.most, d / EYE.near));
}

interface Seating {
  crew: BoatSeat[];
  rest: BoatSeat[];
}

function seatingOf(kind: CraftKind, index: number): Seating {
  if (kind === "raft")
    return {
      crew: [],
      rest: [
        { x: 1.1, z: 0.6, yaw: 0.5, oar: 0, helm: false },
        { x: -1.1, z: -0.6, yaw: 3.4, oar: 0, helm: false },
        { x: 0.6, z: -0.8, yaw: -1.2, oar: 0, helm: false },
        { x: -0.8, z: 0.8, yaw: 1.9, oar: 0, helm: false },
      ],
    };
  const { length, beam } = CRAFT_SIZE[kind];
  const all = boatSeats({ index, length, beam }, 40, { rows: kind === "row" });
  const crew = all.filter((s) => s.oar !== 0 || s.helm);
  // (The engine and the wheel are where a motor boat's helm sits.)
  const rest = all.filter(
    (s) => s.oar === 0 && !s.helm && (kind === "row" || s.x > -1.5)
  );
  return { crew, rest };
}

export class SplashPeople {
  readonly splashes = new SplashDraw(48);
  private readonly lamp = { value: 0 };
  readonly crafts = new CraftDraw(
    EVERYONE_CRAFTS + 3,
    createCraftMaterial({ uLamp: this.lamp })
  );
  readonly meshes: Object3D[] = [this.splashes.mesh, this.crafts.mesh];
  plan: SplashPlan | null = null;
  private planTrack: SimTrack | null = null;
  private planRecipe: ShipRecipe | null = null;
  private planEveryone = false;
  private steps: ReturnType<typeof splashPlanSteps> | null = null;
  /** Which of them is Blackbeard (the last to jump off the Queen Anne's
   *  Revenge), or −1, and when he is first at her rail. */
  private captain = -1;
  captainT: number | null = null;
  /** The rescue, for the store: the same object while the plan is. */
  rescue: RescueTime | null = null;
  private seating: Seating[] = [];
  private readonly person = createCrewPerson();
  private readonly state = createSplashState();
  private readonly at: (CraftState & { k: number; sea: number })[] = [];

  /** Works out who, once the run is known to its end. */
  private ensure(
    s: PlaybackState,
    spec: ShipSpec,
    recipe: ShipRecipe,
    isEveryone: boolean
  ): void {
    // (Nobody leaves her while the kraken is still to be beaten.)
    const track = s.done && s.kraken !== "fight" ? s.track : null;
    if (
      this.planTrack === track &&
      this.planRecipe === recipe &&
      this.planEveryone === isEveryone
    )
      return;
    this.planEveryone = isEveryone;
    this.planTrack = track;
    this.planRecipe = recipe;
    this.plan = null;
    this.rescue = null;
    this.captain = -1;
    this.captainT = null;
    this.seating = [];
    const story = storyIdOf(spec);
    // (A little boat is not packed like a liner.)
    const aboard = Math.round(spec.loa * MOST_PER_M);
    this.steps = track
      ? splashPlanSteps(track, spec.id, story, splashShapeOf(recipe), {
          people: Math.min(isEveryone ? EVERYONE : PEOPLE, aboard),
          crafts: (isEveryone ? EVERYONE_CRAFTS : CRAFTS) - 1,
          isEveryone,
          modern: recipe.paint?.boat?.cover !== undefined || isLater(spec.id),
          isBlocked: surroundingsOf(spec, track, s.openings),
          ...(isEveryone
            ? {
                rescue: {
                  people: Math.min(CROWD[s.quality], aboard),
                  endT: runEndT(track, s.rammerTrack, true) ?? undefined,
                  by: rescuersFor(spec.id, story).map((id) => {
                    const by = getShip(id);
                    return {
                      ship: id,
                      shape: splashShapeOf(recipeFor(by)),
                      draughtM: by.draught,
                    };
                  }),
                },
              }
            : {}),
        })
      : null;
  }

  /** A little of the working out each frame. */
  private work(s: PlaybackState, spec: ShipSpec): void {
    if (!this.steps) return;
    const until = performance.now() + PLAN_MS;
    let step = this.steps.next();
    while (!step.done && performance.now() < until) step = this.steps.next();
    if (!step.done) return;
    this.steps = null;
    this.plan = step.value;
    if (this.plan && spec.id === "revenge") {
      const { people } = this.plan;
      people.forEach((p, i) => {
        if (p.jumpT > (people[this.captain]?.jumpT ?? -Infinity))
          this.captain = i;
      });
      this.captainT = people[this.captain]?.showT ?? null;
    }
    const r = this.plan?.rescue;
    const end = runEndT(s.track, s.rammerTrack, true) ?? 0;
    if (r)
      this.rescue = {
        ship: r.ship,
        from: r.from,
        to: r.to,
        clockS:
          r.from >= end - 1
            ? rescueClockS(storyIdOf(spec), spec.clockLapse !== undefined)
            : null,
      };
    this.seating = (this.plan?.crafts ?? []).map((c, i) =>
      seatingOf(c.kind, i)
    );
    this.at.length = 0;
    for (let i = 0; i < this.seating.length; i += 1)
      this.at.push({ shown: 0, x: 0, y: 0, yaw: 0, way: 0, k: 1, sea: 0 });
  }

  begin(): void {
    this.splashes.begin();
    this.crafts.begin();
  }

  end(): void {
    this.splashes.end();
    this.crafts.end();
  }

  /** Everybody now, into the lifeboats' draws. */
  draw(
    s: PlaybackState,
    spec: ShipSpec,
    recipe: ShipRecipe,
    runtime: SceneRuntime,
    camera:
      PerspectiveCamera | { position: { x: number; y: number; z: number } },
    clock: number,
    near: CrewDraw,
    far: CrewDraw,
    nearM: number,
    day: boolean,
    orange: number,
    reducedMotion: boolean,
    isEveryone: boolean
  ): void {
    this.ensure(s, spec, recipe, isEveryone);
    this.work(s, spec);
    const { plan } = this;
    const { frame } = runtime;
    if (!plan || !frame) return;
    const { t } = s;
    const cam = camera.position;
    const lamp = day ? 0 : 1;
    this.lamp.value = lamp;
    this.splashes.material.color.setScalar(day ? 1 : NIGHT_LIGHT);
    const q = this.person;
    q.orange = orange;
    q.bright = orange > 0;
    q.captain = false;
    const put = () => {
      const d2 =
        (q.x - cam.x) ** 2 + (q.y + 1 - cam.y) ** 2 + (q.z - cam.z) ** 2;
      if (s.quality !== "low" && d2 < nearM * nearM && near.add(q)) return;
      far.add(q);
    };
    const first = plan.bursts[0].from - 45;
    if (t < first) return;
    // The boats, and who came in them.
    for (let i = 0; i < plan.crafts.length; i += 1) {
      const c = plan.crafts[i];
      const a = this.at[i];
      craftAt(c, t, a);
      const x = a.x;
      const z = -a.y;
      a.sea = runtime.seaY(x, z);
      const d = Math.hypot(x - cam.x, a.sea - cam.y, z - cam.z);
      a.k = eyeScale(d) * a.shown;
      if (a.shown <= 0.01 || d > FAR_M) {
        a.k = 0;
        continue;
      }
      const wave = reducedMotion ? 0 : clock;
      const nod = 0.03 * Math.sin(wave * 1.1 + i * 2);
      const roll = 0.045 * Math.sin(wave * 1.4 + i);
      this.crafts.add(c.kind, x, a.sea, z, a.k, a.yaw, nod, roll);
      const seat = this.seating[i];
      const hip = CRAFT_HIP_M[c.kind];
      const crew = isEveryone
        ? Math.min(EVERYONE_CREW, seat.crew.length)
        : seat.crew.length;
      for (let j = 0; j < crew; j += 1) {
        const w = seat.crew[j];
        this.seated(i, w, hip);
        q.who = 900 + i * 31 + j * 7;
        q.row = w.oar !== 0 && s.playing ? a.way : 0;
        q.oar = w.oar;
        q.arms = w.helm ? 0.95 : 0.7;
        q.phase = i * 1.7;
        this.lit(lamp, 0.4, 1.7);
        put();
      }
    }
    // The people.
    const st = this.state;
    for (let i = 0; i < plan.people.length; i += 1) {
      const p = plan.people[i];
      if (t < p.showT) continue;
      // (The low tier: two in three of them.)
      if (s.quality === "low" && i % 3 === 2 && i !== this.captain) continue;
      splashPersonAt(p, t, frame.bodies, st);
      if (st.where === "none") continue;
      // (Nobody who waits for the big ship has a boat.)
      const a = p.net ? null : this.at[p.craft];
      const size = 0.95 + 0.1 * ((p.who * 0.618) % 1);
      q.who = p.who * 5 + 2;
      q.captain = i === this.captain;
      q.row = 0;
      q.oar = 0;
      q.phase = p.who * 1.3;
      q.pitch = 0;
      q.bank = 0;
      q.spread = 0;
      q.stride = 0;
      q.wave = 0;
      q.lean = 0;
      const sea = runtime.seaY(st.x, -st.y);
      if (a && (st.where === "boat" || st.where === "climb")) {
        if (a.k <= 0) continue;
        const { kind } = plan.crafts[p.craft];
        const seat = this.seatOf(p);
        const hip = CRAFT_HIP_M[kind];
        this.seated(p.craft, seat, hip);
        q.scale *= size;
        q.arms = 0.75;
        // Now and then somebody waves the next one over.
        if (st.where === "boat" && p.who % 5 === 1 && !reducedMotion)
          q.wave = clamp01((Math.sin(clock * 0.6 + p.who) - 0.55) * 6);
        if (st.where === "climb") {
          // From the water by its side, up and over, and down on a seat.
          const u = st.u;
          const m = ease(u);
          const side = this.sideOf(p.craft, st.x, st.y);
          const [bx, bz] = this.alongside(p.craft, seat, side);
          const seatY = q.y;
          const from = a.sea - 1.2 * a.k;
          q.x = bx + (q.x - bx) * ease((u - 0.25) / 0.75);
          q.z = bz + (q.z - bz) * ease((u - 0.25) / 0.75);
          q.y = from + (seatY - from) * m + Math.sin(Math.PI * m) * 0.75 * a.k;
          q.sit = ease((u - 0.6) / 0.4);
          q.arms = 0.75 + 1.6 * Math.sin(Math.PI * u);
          q.pitch = 0.5 * Math.sin(Math.PI * u);
          q.lean = 0.2 * Math.sin(Math.PI * u);
        }
        this.lit(lamp, 0.35, 1.6);
        put();
      } else {
        const d = Math.hypot(st.x - cam.x, st.z - cam.y, -st.y - cam.z);
        if (d > FAR_M) continue;
        let k = eyeScale(d);
        let x = st.x;
        let z = -st.y;
        let y = st.z;
        const inWater =
          st.where === "dunk" ||
          st.where === "float" ||
          st.where === "paddle" ||
          st.where === "swim";
        if (inWater) y = sea;
        if (st.where === "swim" && a && a.k > 0) {
          const seat = this.seatOf(p);
          // To the boat's side, wherever it has got to.
          const side = this.sideOf(p.craft, st.x, st.y);
          const [bx, bz] = this.alongside(p.craft, seat, side);
          x += (bx - x) * st.u;
          z += (bz - z) * st.u;
          k += (a.k - k) * st.u;
          st.yaw = Math.atan2(-(bz + st.y), bx - st.x);
        }
        q.scale = k * size * st.grow;
        q.x = x;
        q.y = y - st.sink * q.scale;
        q.z = z;
        q.yaw = st.yaw;
        q.sit = st.sit;
        q.arms = st.arms;
        q.lean = st.lean;
        q.stride = st.stride;
        q.wave = st.wave;
        q.spread = st.spread;
        q.pitch = st.pitch;
        q.bank = st.bank;
        if (reducedMotion) {
          // No tumbling: feet first, arms out.
          if (st.where === "air" || st.where === "dunk") {
            q.pitch = 0;
            q.yaw = p.yaw;
            q.sit = 0;
            q.lean = 0;
            q.arms = 0.5;
          }
          q.stride = 0;
        }
        // (The big ship's floodlights down her side, and her deck lights.)
        this.lit(
          lamp,
          st.where === "net" || st.where === "rail" ? 1 : 0.7,
          2.2
        );
        put();
      }
      const age = t - p.hitT;
      if (age > 0 && age < SPLASH_SEEN_S) {
        const x = p.hit[0];
        const z = -p.hit[1];
        const y = runtime.seaY(x, z);
        const k = eyeScale(Math.hypot(x - cam.x, y - cam.y, z - cam.z));
        this.splashes.add(x, y, z, k, age, p.splash, (p.who * 0.377) % 1);
      }
    }
  }

  private seatOf(p: { craft: number; seat: number }): BoatSeat {
    const { rest } = this.seating[p.craft];
    return rest[p.seat % rest.length];
  }

  /** `q` in a seat of a boat (its feet, as the figure hangs from its hips). */
  private seated(i: number, w: BoatSeat, hip: number): void {
    const a = this.at[i];
    const q = this.person;
    const c = Math.cos(a.yaw);
    const s = Math.sin(a.yaw);
    q.scale = a.k;
    q.x = a.x + (w.x * c + w.z * s) * a.k;
    q.z = -a.y + (-w.x * s + w.z * c) * a.k;
    q.y = a.sea + (hip - HIP[1]) * a.k;
    q.yaw = a.yaw + w.yaw;
    q.sit = 1;
    q.lean = 0.06;
    q.stride = 0;
    q.wave = 0;
    q.pitch = 0;
    q.bank = 0;
    q.spread = 0;
  }

  /** The side of a boat (its + z or −) nearer an earth point. */
  private sideOf(i: number, x: number, y: number): 1 | -1 {
    const a = this.at[i];
    const dx = x - a.x;
    const dz = -(y - a.y);
    return dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw) >= 0 ? 1 : -1;
  }

  /** Where a swimmer comes alongside, by their seat (three x, z). */
  private alongside(i: number, w: BoatSeat, side: 1 | -1): [number, number] {
    const a = this.at[i];
    const { beam } = CRAFT_SIZE[this.plan!.crafts[i].kind];
    const lz = side * (beam / 2 + 0.55);
    const c = Math.cos(a.yaw);
    const s = Math.sin(a.yaw);
    return [a.x + (w.x * c + lz * s) * a.k, -a.y + (-w.x * s + lz * c) * a.k];
  }

  private lit(lamp: number, power: number, up: number): void {
    const q = this.person;
    q.lamp = lamp * power;
    q.lampX = Math.cos(q.yaw) * 0.9;
    q.lampZ = -Math.sin(q.yaw) * 0.9;
    q.lampY = up;
  }

  dispose(): void {
    this.splashes.dispose();
    this.crafts.dispose();
  }
}

/** Open boats with engines by then, though her own are not enclosed. */
function isLater(id: ShipSpec["id"]): boolean {
  return ["doria", "stockholm", "heritage", "asphalt", "poseidon"].includes(id);
}

function clamp01(u: number): number {
  return u < 0 ? 0 : u > 1 ? 1 : u;
}
function ease(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}
