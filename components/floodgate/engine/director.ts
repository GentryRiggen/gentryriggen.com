import { CELL, HALF, isOnMap, N } from "@/lib/floodgate/grid";
import { levelAt } from "@/lib/floodgate/sim";
import type { Session, SessionEvent } from "@/lib/floodgate/types";
import type { Eye, Pose } from "./camera";

/**
 * The few times the picture moves by itself: something is worth seeing. It
 * never takes the picture out of a hand; a moment waits a little for the hand
 * to go, and is dropped if it stays. Any touch ends one where it is.
 */

interface Shot {
  /** Worked out as it begins. */
  to(): Partial<Pose>;
  /** Seconds to get there, and until the next. */
  ease: number;
  last: number;
  /** Each picture while it is on. */
  live?(dt: number): void;
}
interface Act {
  /** A greater one takes over from a lesser. */
  readonly rank: number;
  /** Seconds before it starts, and how long it is worth waiting for. */
  readonly after: number;
  readonly keeps: number;
  /** Null: nothing to show after all. */
  shots(): readonly Shot[] | null;
}

/** The hand has to be gone this long. */
const HAND_GONE = 0.35;
const FRONT = 48;
/** A look at a new house: less than anything else worth seeing. */
const A_LOOK = 1.5;
/** How close the town is seen as it becomes a village. */
const TOWN_NEAR = 0.34;

export class Director {
  isCalm = false;
  private act: Act | null = null;
  private shots: readonly Shot[] = [];
  private at = 0;
  private left = 0;
  private waiting: { act: Act; wait: number; left: number }[] = [];
  private back: Pose | null = null;
  /** How it was seen as the last flood was let go. */
  private before: Pose | null = null;
  private gone = 1;

  constructor(private readonly eye: Eye) {}

  /** The picture is moving by itself, to show something. */
  get isShowing(): boolean {
    return this.act !== null && this.act.rank > 1;
  }

  /** A hand, or something else that says where to look. */
  end(): void {
    if (this.act) this.eye.halt();
    this.act = null;
    this.back = null;
    this.waiting = this.waiting.filter((w) => w.act.rank > 1);
  }
  clear(): void {
    this.act = null;
    this.back = null;
    this.waiting = [];
  }

  /** From the whole block to where the river is worth looking at. */
  arrive(s: Session): void {
    this.clear();
    const { eye } = this;
    eye.work = 1;
    this.before = null;
    const spot = whereToWork(s, eye.camera.aspect < 0.8);
    if (!spot) return;
    const at = { ...spot, near: spot.near * (eye.isSmall ? 0.8 : 1) };
    eye.work = at.near;
    if (this.isCalm) {
      eye.cut(eye.poseOf(at.x, at.z, at.near));
      return;
    }
    this.waiting.push({
      wait: 0.45,
      left: 3,
      act: {
        rank: 1,
        after: 0,
        keeps: 3,
        shots: () => [
          { to: () => eye.poseOf(at.x, at.z, at.near), ease: 2.1, last: 2.1 },
        ],
      },
    });
  }

  hear(e: SessionEvent, s: Session): void {
    if (this.isCalm) return;
    const act = this.actFor(e, s);
    if (act) this.waiting.push({ act, wait: act.after, left: act.keeps });
  }

  private actFor(e: SessionEvent, s: Session): Act | null {
    switch (e.kind) {
      case "find": {
        const { x, z, r } = e.find;
        return {
          rank: 4,
          after: 0,
          keeps: 5,
          shots: () =>
            this.closeUp(x, levelAt(s.field, x, z), z, 0.1 + r * 0.022),
        };
      }
      case "goal":
        return this.nod(3, e.goal.x, e.goal.z, s);
      case "granted": {
        const { at } = e.wish.wants;
        return this.nod(3, at.x, at.z, s);
      }
      case "built":
        // Somebody moves in: always worth a visit.
        if (s.years)
          return {
            rank: 3,
            after: 0.2,
            keeps: 4,
            shots: () => {
              const y = levelAt(s.field, e.x, e.z);
              const [close] = this.closeUp(e.x, y, e.z, 0.3);
              return [close, { to: () => this.town(s), ease: 1.3, last: 1.2 }];
            },
          };
        // The first of a few; the others stand by it.
        return e.isAgain || this.waiting.some((w) => w.act.rank === A_LOOK)
          ? null
          : { ...this.nod(A_LOOK, e.x, e.z, s), after: 0.9, keeps: 5 };
      case "rank":
        return s.town
          ? {
              rank: 4,
              after: 0.9,
              keeps: 6,
              shots: () => this.townShot(s),
            }
          : null;
      case "burst":
        return e.size > 0.45 ? this.nod(2, e.x, e.z, s) : null;
      case "flood":
        return this.flood(s);
      case "seen":
        // Whatever it was following, back to the town.
        return {
          rank: 2.2,
          after: 0,
          keeps: 2,
          shots: () => [{ to: () => this.town(s), ease: 1.4, last: 1.6 }],
        };
      case "rewound":
        // To where it was seen from before the lever.
        return {
          rank: 3,
          after: 0,
          keeps: 1,
          shots: () => [
            { to: () => this.before ?? this.town(s), ease: 1, last: 1 },
          ],
        };
      case "home-wet":
        return this.nod(2.5, e.x, e.z, s);
      case "surge":
        if (s.years) return null;
        return e.size > 0.3 ? this.surge(s, e.size) : null;
      case "awake":
        return {
          rank: 5,
          after: 1.6,
          keeps: 8,
          shots: () => this.slowTurn(),
        };
      default:
        return null;
    }
  }

  private closeUp(x: number, y: number, z: number, near: number): Shot[] {
    const { eye } = this;
    const was = this.from();
    // It lies in a hole: from the side that looks into it, the nearest there
    // is to where the hand had it, and no steeper than it has to be.
    const close = () => {
      const to = { ...eye.poseOf(x, z, near), y };
      for (const up of [0.12, 0.3, 0.5])
        for (const round of [0.3, -0.3, 0.8, -0.8, 1.4, -1.4]) {
          const at = { ...to, yaw: was.yaw + round, pitch: to.pitch + up };
          if (eye.isClear(at, x, y + 0.6, z)) return at;
        }
      return { ...to, yaw: was.yaw + 0.2, pitch: 1.2 };
    };
    return [
      { to: close, ease: 1.1, last: 2.9 },
      { to: () => was, ease: 1.3, last: 1.2 },
    ];
  }

  /** The town from low down, while what is new in it goes up. */
  private townShot(s: Session): Shot[] | null {
    if (!s.town) return null;
    const { eye } = this;
    const { at } = s.town.plan;
    const was = this.from();
    const close = () => {
      const to = eye.poseOf(at.x, at.z, TOWN_NEAR);
      const y = levelAt(s.field, at.x, at.z);
      // No hill between it and the eye, and as low as that allows.
      for (const pitch of [0.42, 0.55, 0.7])
        for (const round of [0, 0.35, -0.35, 0.8, -0.8]) {
          const from = { ...to, yaw: was.yaw + round, pitch };
          if (eye.isClear(from, at.x, y + 2, at.z)) return from;
        }
      return to;
    };
    return [
      { to: close, ease: 0.9, last: 3.9 },
      { to: () => was, ease: 1.3, last: 1.2 },
    ];
  }

  /** Over towards it, only if it can't be seen. */
  private nod(rank: number, x: number, z: number, s: Session): Act {
    const { eye } = this;
    return {
      rank,
      after: 0.1,
      keeps: 2.5,
      shots: () => {
        if (eye.sees(x, levelAt(s.field, x, z), z)) return null;
        const was = this.from();
        const share = Math.max(0.34, Math.min(0.8, eye.share * 1.1));
        const to = () => eye.poseOf(x, z, share);
        return [
          { to, ease: 0.9, last: 1.9 },
          { to: () => was, ease: 1.1, last: 1 },
        ];
      },
    };
  }

  /** Sinks a little and goes along with the head of the wave. */
  private surge(s: Session, size: number): Act {
    const { eye } = this;
    return {
      rank: 2,
      after: 0.05,
      keeps: 0.8,
      shots: () => {
        const was = this.from();
        const front = new Front(s);
        const { x, z } = s.valley.gate;
        const near = Math.max(0.3, Math.min(0.62, eye.share));
        let look = { x, z };
        const pose = () => {
          const to = eye.poseOf(look.x, look.z, near * 0.86);
          return { ...to, pitch: Math.max(0.34, to.pitch - 0.14) };
        };
        let age = 0;
        return [
          {
            to: pose,
            ease: 0.9,
            last: 1.6 + 1.4 * size,
            live: (dt) => {
              age += dt;
              eye.tremble(0.5 * size * Math.min(1, age * 3));
              const at = front.look(dt);
              if (at) {
                const k = 1 - Math.exp(-dt * 3);
                look = {
                  x: look.x + (at.x - look.x) * k,
                  z: look.z + (at.z - look.z) * k,
                };
              }
              eye.go(pose(), 0.9);
            },
          },
          { to: () => was, ease: 1.6, last: 1.4 },
        ];
      },
    };
  }

  private town(s: Session): Partial<Pose> {
    const { x, z } = s.valley.town;
    return this.eye.poseOf(x * 0.6, z + 2, 0.66);
  }

  /** With the head of it down from the gate, and then the whole town until it
   * has gone by. */
  private flood(s: Session): Act {
    const { eye } = this;
    const { gate } = s.valley;
    return {
      rank: 2,
      after: 0,
      keeps: 1,
      shots: () => {
        this.before = eye.pose;
        const front = new Front(s);
        let look = { x: gate.x, z: gate.z + 14 };
        const pose = () => {
          const to = eye.poseOf(look.x, look.z, 0.5);
          return { ...to, pitch: Math.max(0.4, to.pitch - 0.12) };
        };
        let age = 0;
        return [
          {
            to: pose,
            ease: 0.8,
            last: 7,
            live: (dt) => {
              age += dt;
              eye.tremble(
                0.4 * Math.min(1, age * 3) * Math.max(0, 1 - age / 4)
              );
              const at = front.look(dt);
              if (at && at.z > look.z - 4) {
                const k = 1 - Math.exp(-dt * 2.2);
                look = {
                  x: look.x + (at.x - look.x) * k,
                  z: look.z + (at.z - look.z) * k,
                };
              }
              eye.go(pose(), 0.9);
            },
          },
          {
            to: () => this.town(s),
            ease: 2.4,
            last: 3,
          },
        ];
      },
    };
  }

  /** Once round, slowly: this is what you made. */
  private slowTurn(): Shot[] {
    const { eye } = this;
    const home = eye.homePose();
    let yaw = home.yaw;
    const LASTS = 20;
    return [
      { to: () => home, ease: 2.2, last: 1.6 },
      {
        to: () => home,
        ease: 1.2,
        last: LASTS,
        live: (dt) => {
          yaw += (dt * Math.PI * 2) / LASTS;
          eye.go({ yaw }, 1.2);
        },
      },
      { to: () => ({ yaw: home.yaw + Math.PI * 2 }), ease: 1.2, last: 1 },
    ];
  }

  /** Where to go back to: where the hand left it. */
  private from(): Pose {
    this.back ??= this.eye.pose;
    return this.back;
  }

  update(dt: number, isHeld: boolean): void {
    this.gone = isHeld ? 0 : this.gone + dt;
    let next: Act | null = null;
    this.waiting = this.waiting.filter((w) => {
      w.wait -= dt;
      if (w.wait > 0) return true;
      w.left -= dt;
      const isFree = this.gone > HAND_GONE || (w.act.rank === 2 && !isHeld);
      const isGreater =
        w.act.rank > Math.max(this.act?.rank ?? 0, next?.rank ?? 0);
      if (isFree && isGreater) {
        next = w.act;
        return false;
      }
      return w.left > 0;
    });
    if (next) this.start(next);
    if (!this.act) return;
    this.left -= dt;
    if (this.left <= 0) {
      this.at += 1;
      if (this.at >= this.shots.length) {
        this.act = null;
        this.back = null;
        return;
      }
      this.cue();
    }
    this.shots[this.at].live?.(dt);
  }

  private start(act: Act): void {
    const shots = act.shots();
    if (!shots) return;
    this.act = act;
    this.shots = shots;
    this.at = 0;
    this.cue();
  }
  private cue(): void {
    const shot = this.shots[this.at];
    this.left = shot.last;
    this.eye.go(shot.to(), shot.ease);
  }
}

/** Where a valley is worth looking at as it opens; null: all of it. */
function whereToWork(s: Session, isUpright: boolean) {
  if (s.dare) return s.dare.dare.look ?? null;
  const { gate, town } = s.valley;
  if (s.mode === "years")
    return isUpright
      ? { x: town.x * 0.6, z: town.z + 2, near: 0.7 }
      : { x: town.x * 0.4, z: 8, near: 0.8 };
  const first = s.goals.find((g) => !g.isDone)?.goal ?? s.goals[0]?.goal;
  if (!first) return null;
  // The gate at the top of the picture, the first thirsty place in it.
  // Upright there is height to spare, and over the gate only the table.
  const k = isUpright ? 0.65 : 0.45;
  return {
    x: gate.x * (1 - k) + first.x * k,
    z: gate.z * (1 - k) + first.z * k,
    near: 0.6,
  };
}

/** The head of a flood: where there is suddenly more water. */
class Front {
  private readonly was = new Float32Array(FRONT * FRONT);
  private readonly step = Math.floor(N / FRONT);
  private wait = 0;
  private at: { x: number; z: number } | null = null;

  constructor(private readonly s: Session) {
    this.read(() => undefined);
  }
  private read(more: (i: number, by: number) => void): void {
    const { water } = this.s.field;
    for (let z = 0; z < FRONT; z += 1)
      for (let x = 0; x < FRONT; x += 1) {
        const i = z * FRONT + x;
        const now = water[z * this.step * N + x * this.step];
        more(i, now - this.was[i]);
        this.was[i] = now;
      }
  }
  look(dt: number): { x: number; z: number } | null {
    this.wait -= dt;
    if (this.wait > 0) return this.at;
    this.wait = 0.15;
    let [sx, sz, sum] = [0, 0, 0];
    this.read((i, by) => {
      if (by < 0.12) return;
      const w = by * by;
      sx += (i % FRONT) * w;
      sz += Math.floor(i / FRONT) * w;
      sum += w;
    });
    if (sum < 0.2) return this.at;
    const wide = this.step * CELL;
    const at = { x: (sx / sum) * wide - HALF, z: (sz / sum) * wide - HALF };
    if (isOnMap(at.x, at.z)) this.at = at;
    return this.at;
  }
}
