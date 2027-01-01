import { topAt } from "@/lib/tattletale/house/space";
import { gapTo } from "@/lib/tattletale/gran/view";
import { isUsingKid } from "@/lib/tattletale/gran/act";
import { BALL } from "@/lib/tattletale/kid";
import { KINDS } from "@/lib/tattletale/kinds";
import type { Command, Round } from "@/lib/tattletale/types";
import type { Eye } from "./eye";
import { floorY, linkPoint, thingPoint, bodyPoint, Z_WALK } from "./layout";

/**
 * Fingers into commands. A tap goes there, or becomes it; a push anywhere is a
 * stick; a drag on a thing shoves it; and while you hide, a press holds the
 * giggle in.
 */

export type Hit =
  | { on: "self" }
  | { on: "thing"; key: number }
  | { on: "spot"; id: string }
  | { on: "link"; id: string }
  | { on: "clock" }
  | { on: "toy" }
  | { on: "floor"; f: number; x: number };

const TAP_MS = 260;
const SLOP = 13;
const FAST = 62;

interface Down {
  id: number;
  x: number;
  y: number;
  at: number;
  hit: Hit;
  is: "maybe" | "stick" | "shove" | "hold";
  nx: number;
  ny: number;
}

export interface StickView {
  x: number;
  y: number;
  dx: number;
  dy: number;
  isRun: boolean;
}

export class Hands {
  private down: Down | null = null;
  private last = { at: -1e9, x: 0, y: 0 };
  private readonly keys = new Set<string>();
  private wasKeys = false;
  /** Where you last tapped, for a mark on the floor. */
  mark: { x: number; y: number; z: number; at: number; isRun: boolean } | null =
    null;

  constructor(
    private readonly eye: Eye,
    private readonly round: () => Round | null,
    private readonly send: (c: Command) => void
  ) {}

  get stick(): StickView | null {
    const d = this.down;
    if (!d || d.is !== "stick") return null;
    const dx = d.nx - d.x;
    const dy = d.ny - d.y;
    return { x: d.x, y: d.y, dx, dy, isRun: Math.hypot(dx, dy) > FAST };
  }

  get isPressing(): boolean {
    return this.down !== null;
  }

  private get isHidden(): boolean {
    const r = this.round();
    return Boolean(r && (r.kid.as || r.kid.spot));
  }

  /** What is under a finger: near enough counts. */
  hit(px: number, py: number): Hit {
    const r = this.round()!;
    const { eye } = this;
    const { house, kid } = r;
    const v = { x: 0, y: 0, z: 0 };
    const gap = (
      x: number,
      y: number,
      z: number,
      half: number,
      tall: number
    ) => {
      const a = eye.toScreen(x, y, z);
      const k = eye.scale;
      const w = Math.max(23, half * k + 5);
      const h = Math.max(46, tall * k + 8);
      const dx = Math.max(0, Math.abs(px - a.x) - w);
      const cy = a.y - h / 2 + 4;
      const dy = Math.max(0, Math.abs(py - cy) - h / 2);
      // Among those it is on, the one whose middle is nearest.
      return dx + dy > 0 ? 1e3 : Math.abs(px - a.x) / w + Math.abs(py - cy) / h;
    };
    if (kid.as) thingPoint(house, kid.as, kid.at, v);
    else bodyPoint(house, kid.at, v);
    const tall = kid.as ? KINDS[kid.as].tall : 1.1;
    let best: Hit = { on: "floor", ...eye.toHouse(px, py) };
    let least = 1e3;
    const offer = (g: number, hit: Hit, weight = 1) => {
      if (g >= 1e3 || g * weight >= least) return;
      least = g * weight;
      best = hit;
    };
    offer(
      gap(v.x, v.y, v.z, kid.as ? KINDS[kid.as].half : 0.26, tall),
      { on: "self" },
      0.7
    );
    for (const t of r.things) {
      thingPoint(house, t.kind, t, v);
      offer(gap(v.x, v.y, v.z, KINDS[t.kind].half, KINDS[t.kind].tall), {
        on: "thing",
        key: t.key,
      });
    }
    if (r.ball)
      offer(gap(r.ball.x, floorY(r.ball.f), 0.1, 0.16, 0.3), {
        on: "thing",
        key: BALL,
      });
    offer(gap(r.toy.x, floorY(r.toy.f), 0.3, 0.16, 0.25), { on: "toy" }, 1.1);
    for (const s of house.spots) {
      const bed = topAt(house, s);
      offer(
        gap(s.x, floorY(s.f), -0.9, 0.42, bed > 0 ? 0.55 : 1.5),
        { on: "spot", id: s.id },
        1.3
      );
    }
    offer(
      gap(house.clock.x, floorY(house.clock.f), -1, 0.34, 2.1),
      { on: "clock" },
      1.1
    );
    for (const l of house.links) {
      if (l.kind === "secret") {
        for (const end of [l.a, l.b])
          offer(
            gap(end.x, floorY(end.f), -1, 0.34, 1.8),
            { on: "link", id: l.id },
            1.2
          );
        continue;
      }
      // On the steps themselves.
      for (let i = 2; i <= 8; i += 1) {
        linkPoint(l, i / 10, v);
        offer(gap(v.x, v.y, v.z, 0.1, 0.35), { on: "link", id: l.id }, 1.4);
      }
    }
    return best;
  }

  press(id: number, x: number, y: number): void {
    const r = this.round();
    if (!r || this.down) return;
    this.down = {
      id,
      x,
      y,
      nx: x,
      ny: y,
      at: performance.now(),
      hit: this.hit(x, y),
      is: "maybe",
    };
    if (this.isHidden && this.isNear(r)) {
      this.down.is = "hold";
      this.send({ do: "hold", isOn: true });
    }
  }

  private isNear(r: Round): boolean {
    return r.phase === "hunt" && (gapTo(r) < 3 || isUsingKid(r));
  }

  move(id: number, x: number, y: number): void {
    const d = this.down;
    const r = this.round();
    if (!d || !r || d.id !== id) return;
    d.nx = x;
    d.ny = y;
    const far = Math.hypot(x - d.x, y - d.y);
    if (d.is === "maybe" && far > SLOP) {
      const { hit } = d;
      const isBeside =
        hit.on === "thing" &&
        !this.isHidden &&
        this.isBeside(r, hit.key) &&
        Math.abs(x - d.x) > Math.abs(y - d.y);
      d.is = isBeside ? "shove" : "stick";
    }
    // While you hold your breath a finger may wander; a real pull means go.
    if (d.is === "hold" && far > 70) {
      this.send({ do: "hold", isOn: false });
      d.is = "stick";
    }
    if (d.is === "shove" && d.hit.on === "thing")
      this.send({ do: "shove", key: d.hit.key, x: this.eye.toHouse(x, y).x });
    if (d.is === "stick") this.push();
  }

  /** Near enough to put your shoulder to it. */
  private isBeside(r: Round, key: number): boolean {
    const t = key === BALL ? r.ball! : r.things.find((o) => o.key === key)!;
    return (
      !r.kid.at.link && t.f === r.kid.at.f && Math.abs(t.x - r.kid.at.x) < 2.6
    );
  }

  private push(): void {
    const s = this.stick;
    if (!s) return;
    const k = Math.max(1, Math.hypot(s.dx, s.dy));
    this.send({ do: "stick", x: s.dx / k, y: -s.dy / k, isRun: s.isRun });
  }

  release(id: number): void {
    const d = this.down;
    const r = this.round();
    if (!d || d.id !== id) return;
    this.down = null;
    if (d.is === "hold") {
      this.send({ do: "hold", isOn: false });
      // A tap on yourself while she is near still lets you out.
      if (performance.now() - d.at < TAP_MS && d.hit.on === "self")
        this.send({ do: "self" });
      return;
    }
    if (d.is === "stick") {
      this.send({ do: "stick", x: 0, y: 0, isRun: false });
      return;
    }
    if (d.is === "shove" || !r) return;
    const now = performance.now();
    if (now - d.at > TAP_MS * 2.5) return;
    const isTwice =
      now - this.last.at < 380 &&
      Math.hypot(d.x - this.last.x, d.y - this.last.y) < 60;
    this.last = { at: now, x: d.x, y: d.y };
    const does = r.gran.doing.do;
    this.tap(r, d.hit, isTwice || does === "gasp" || does === "chase");
  }

  private tap(r: Round, hit: Hit, isRun: boolean): void {
    switch (hit.on) {
      case "self":
        if (this.isHidden) this.send({ do: "self" });
        return;
      case "thing":
        if (hit.key !== BALL) this.send({ do: "become", key: hit.key, isRun });
        else this.send({ do: "go", ...r.ball!, isRun });
        return;
      case "spot":
        this.send({ do: "hide", spot: hit.id, isRun });
        return;
      case "link":
        this.send({ do: "go", f: 0, x: 0, isRun, link: hit.id });
        return;
      case "clock":
        this.send({ do: "home", isRun });
        return;
      case "toy":
        this.send({ do: "squeak", isRun });
        return;
      case "floor":
        this.mark = {
          x: hit.x,
          y: floorY(hit.f),
          z: Z_WALK,
          at: performance.now(),
          isRun,
        };
        this.send({ do: "go", f: hit.f, x: hit.x, isRun });
    }
  }

  cancel(): void {
    // Whatever the finger was about to do, it didn't.
    this.down = null;
    this.keys.clear();
    this.wasKeys = false;
    if (!this.round()) return;
    this.send({ do: "hold", isOn: false });
    this.send({ do: "stick", x: 0, y: 0, isRun: false });
  }

  key(code: string, isDown: boolean): boolean {
    const known = [
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "KeyA",
      "KeyD",
      "KeyW",
      "KeyS",
      "Space",
      "ShiftLeft",
      "ShiftRight",
      "Enter",
    ];
    if (!known.includes(code)) return false;
    const r = this.round();
    if (!r) return true;
    if (isDown && this.keys.has(code)) return true;
    if (isDown) this.keys.add(code);
    else this.keys.delete(code);
    if (code === "Space") this.send({ do: "hold", isOn: isDown });
    else if (code === "Enter" && isDown) this.act(r);
    return true;
  }

  /** Enter: be the nearest thing, or yourself again. */
  private act(r: Round): void {
    if (this.isHidden) {
      this.send({ do: "self" });
      return;
    }
    const near = r.things
      .filter((t) => t.f === r.kid.at.f && Math.abs(t.x - r.kid.at.x) < 2)
      .sort(
        (a, b) => Math.abs(a.x - r.kid.at.x) - Math.abs(b.x - r.kid.at.x)
      )[0];
    if (near) this.send({ do: "become", key: near.key, isRun: false });
  }

  /** Each frame: keys and a game controller are a stick too. */
  tick(): void {
    // A finger that was down before she came near holds the giggle in too.
    const r = this.round();
    if (r && this.down?.is === "maybe" && this.isHidden && this.isNear(r)) {
      this.down.is = "hold";
      this.send({ do: "hold", isOn: true });
    }
    const has = (...codes: string[]) => codes.some((c) => this.keys.has(c));
    let x =
      (has("ArrowRight", "KeyD") ? 1 : 0) - (has("ArrowLeft", "KeyA") ? 1 : 0);
    let y =
      (has("ArrowUp", "KeyW") ? 1 : 0) - (has("ArrowDown", "KeyS") ? 1 : 0);
    let isRun = has("ShiftLeft", "ShiftRight");
    const pad =
      typeof navigator !== "undefined" ? navigator.getGamepads?.()[0] : null;
    if (pad && Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0) > 0.3) {
      x = pad.axes[0];
      y = -pad.axes[1];
      isRun = Math.hypot(x, y) > 0.85;
    }
    const isOn = x !== 0 || y !== 0;
    if (isOn || this.wasKeys) this.send({ do: "stick", x, y, isRun });
    this.wasKeys = isOn;
  }
}
