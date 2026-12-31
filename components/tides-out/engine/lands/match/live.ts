import {
  BufferAttribute,
  Color,
  Euler,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type CanvasTexture,
  type Material,
  type Object3D,
} from "three";
import { LANE } from "@/lib/tides-out/lands/match/bowl";
import { roadAtRound, TOWER } from "@/lib/tides-out/lands/match/dive";
import { COURSE } from "@/lib/tides-out/lands/match/golf";
import { TRACK } from "@/lib/tides-out/lands/match/hurdle";
import {
  EDGE,
  GREEN,
  MILL,
  POOL,
  RACE,
  STANDS,
  TROPHY,
} from "@/lib/tides-out/lands/match/park";
import { MAT } from "@/lib/tides-out/lands/match/sumo";
import type { MatchWorld } from "@/lib/tides-out/lands/match/world";
import { dice, noise, smooth, TURN } from "@/lib/tides-out/math";
import type { Session } from "@/lib/tides-out/session";
import { Shoal } from "../../crowd";
import { crisp, drum, hoop, lathe } from "../../models/kit";
import { fun, soft } from "../../toys/bits";
import { painted, plainGnome, solid, weld } from "../gear";
import type { Extra, LandExtra, LandModel } from "../types";
import { levelFloor } from "./ground";
import { Arms, Legs } from "./limbs";
import * as M from "./models";
import * as P from "./players";
import {
  alongX,
  DEEP,
  roundAbout,
  Stands,
  sweep,
  TALL,
  WALL,
  type Row,
  type StandPlan,
} from "./stands";
import { AIR } from "../../air";

const E = new Euler();
const Q = new Quaternion();
const V = new Vector3();
const { red, cream, white, teal, navy, yellow } = M.HUE;

type Move = (dt: number, t: number, s: Session) => void;

/** Everything at the Big Match but the car, the flag, the ramps and toys. */
export class MatchView implements LandExtra {
  private readonly w: MatchWorld;
  private readonly bin: { dispose(): void }[] = [];
  /** One a frame for each thing that moves. */
  private readonly moves: Move[] = [];
  private stands: Stands | null = null;
  /** Whether they get up as she goes by: not where she is miles away. */
  private near = 1;

  constructor(private readonly o: Extra) {
    this.w = o.world as MatchWorld;
    const { w } = this;
    if (w.park) this.park();
    if (w.kick) this.kick();
    if (w.hurdles) this.hurdles();
    if (w.bowl) this.bowl();
    if (w.golf) this.golf();
    if (w.dive) this.dive();
    if (w.sumo) this.sumo();
  }

  private keep<X extends { dispose(): void }>(x: X): X {
    this.bin.push(x);
    return x;
  }
  private model(id: string, make: () => LandModel): LandModel {
    return this.o.stock.get(`match-${id}`, make) as LandModel;
  }
  private mesh(
    g: BufferGeometry,
    m: Material = this.o.stock.satin,
    into: Object3D = this.o.into
  ): Mesh {
    const mesh = new Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    into.add(mesh);
    return mesh;
  }
  private thing(id: string, make: () => LandModel, into?: Object3D): Mesh {
    const m = this.model(id, make);
    const mesh = this.mesh(m.body, undefined, into);
    if (m.glow) mesh.add(new Mesh(m.glow, this.o.stock.glow));
    return mesh;
  }
  private group(): Group {
    const g = new Group();
    this.o.into.add(g);
    return g;
  }
  private shoal(
    id: string,
    make: () => LandModel,
    n: number,
    into: Object3D = this.o.into
  ): Shoal {
    const q = new Shoal(this.model(id, make).body, this.o.stock.satin, n).into(
      into
    );
    q.mesh.receiveShadow = true;
    this.keep(q.mesh);
    return q;
  }
  private floor(...how: [Parameters<typeof levelFloor>[0], ...unknown[]]) {
    const [kind, at, size] = how as [
      Parameters<typeof levelFloor>[0],
      [number, number]?,
      [number, number]?,
    ];
    const mesh = levelFloor(kind, AIR.uGrain.value!, at, size);
    this.keep(mesh.geometry);
    this.keep(mesh.material);
    this.o.into.add(mesh);
  }
  private crowdOf(plans: readonly StandPlan[], isRound = true, near = 1) {
    this.stands = this.keep(
      new Stands(this.o.stock, plans, this.o.font, isRound)
    );
    this.near = near;
    this.o.into.add(this.stands.root);
  }
  /** Hills a long way off, and a wood along the bottom of them. */
  private hills(x: number, z: number, r: number, trees = 40): void {
    const p: [number, number, number][] = [];
    const f: [number, number, number][] = [];
    const [N, ROWS] = [72, 5];
    for (let j = 0; j <= ROWS; j += 1)
      for (let i = 0; i < N; i += 1) {
        const a = (i / N) * TURN;
        const out = r + j * 62;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const h =
          (j / ROWS) *
          (24 + 96 * noise(c * 2.6 + 9, s * 2.6 + j * 0.4)) *
          (j === ROWS ? 0.55 : 1);
        p.push([x + c * out, h - 1, z + s * out]);
        if (j === ROWS) continue;
        const [q, e] = [j * N + i, j * N + ((i + 1) % N)];
        f.push([q, q + N, e], [e, q + N, e + N]);
      }
    const g = this.keep(solid(p, f));
    const at = g.getAttribute("position");
    const c = new Float32Array(at.count * 3);
    const hue = new Color();
    for (let i = 0; i < at.count; i += 3) {
      const k = noise(at.getX(i) / 60, at.getZ(i) / 60);
      hue.set(0x4c8a3a).lerp(V2.set(0x9aa84a), k);
      for (let j = 0; j < 3; j += 1) c.set([hue.r, hue.g, hue.b], (i + j) * 3);
    }
    g.setAttribute("color", new BufferAttribute(c, 3));
    const mesh = this.mesh(g, this.o.stock.dull);
    mesh.castShadow = false;
    const wood = this.shoal("tree", M.tree, trees);
    const roll = dice(r / 1000);
    wood.start();
    for (let i = 0; i < trees; i += 1) {
      const a = roll() * TURN;
      const out = r + 6 + 60 * roll();
      wood.put(
        x + Math.cos(a) * out,
        2,
        z + Math.sin(a) * out,
        roll() * TURN,
        0.9 + 1.1 * roll()
      );
    }
    wood.farFromHere();
    wood.done();
    wood.mesh.castShadow = false;
  }
  /** A roof on part of a stand, on its own poles, with pennants along it. */
  private roof(row: Row, rows: number): void {
    const back = rows * DEEP + 6;
    const top = WALL + rows * TALL + 34;
    const list = [
      sweep(
        row,
        [
          [back + 3, top - 4, 0xf6f1e4],
          [back * 0.55, top + 2, 0xffffff],
          [back * 0.2, top - 3, teal],
          [back * 0.2 - 1, top - 6, 0],
        ],
        true
      ),
    ];
    const bones = fun((s) => {
      row.forEach((p, i) => {
        if (i % 3) return;
        s.strut(
          [p.x + p.ox * (back + 1), -2, p.z + p.oz * (back + 1)],
          [p.x + p.ox * (back + 3), top + 13, p.z + p.oz * (back + 3)],
          2,
          2,
          navy
        );
        s.strut(
          [p.x + p.ox * (back + 3), top + 12, p.z + p.oz * (back + 3)],
          [p.x + p.ox * back * 0.24, top - 2, p.z + p.oz * back * 0.24],
          0.7,
          0.7,
          white
        );
      });
    }, M.BIG)().body;
    this.mesh(this.keep(weld(list)), this.o.stock.dull).receiveShadow = false;
    this.mesh(this.keep(bones));
    const flags = this.shoal("pennant", pennant, row.length);
    this.moves.push((_dt, t) => {
      flags.start();
      row.forEach((p, i) => {
        if (i % 3) return;
        flags.put(
          p.x + p.ox * (back + 3),
          top + 13,
          p.z + p.oz * (back + 3),
          1.1 + 0.35 * Math.sin(t * 1.3 + i),
          2,
          0,
          0.12 * Math.sin(t * 5 + i)
        );
      });
      flags.done();
    });
  }
  /** Who is winning. The other lot went home. */
  private scoreboard(x: number, y: number, z: number, yaw: number) {
    const { font } = this.o;
    const map = this.keep(painted(768, 384, () => {})) as CanvasTexture;
    const c = (map.image as HTMLCanvasElement).getContext("2d")!;
    const draw = (n: number) => {
      c.fillStyle = "#0c1a26";
      c.fillRect(0, 0, 768, 384);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#fff3dc";
      c.font = `62px ${font}`;
      c.fillText("HOME", 200, 78);
      c.fillText("AWAY", 568, 78);
      c.fillStyle = "#1c3346";
      c.fillRect(380, 40, 8, 304);
      c.fillStyle = "#ffc21e";
      c.font = `210px ${font}`;
      c.fillText(String(n), 200, 238);
      c.font = `74px ${font}`;
      c.fillStyle = "#ff7a4a";
      c.fillText("GONE", 568, 198);
      c.fillText("HOME", 568, 278);
      map.needsUpdate = true;
    };
    draw(0);
    const g = this.group();
    g.position.set(x, y, z);
    g.rotation.y = -yaw;
    this.thing("scoreboard", scoreframe, g);
    const face = this.mesh(
      this.keep(new PlaneGeometry(56, 28).rotateY(Math.PI / 2)),
      this.keep(new MeshBasicMaterial({ map })),
      g
    );
    face.castShadow = false;
    face.position.set(1.4, 0, 0);
    return draw;
  }

  // ---- The park

  private park(): void {
    const { o, w } = this;
    const p = w.park!;
    // Set well back: whatever follows her has to have somewhere to be.
    const R = EDGE + 28;
    const row = roundAbout(0, 0, R, STANDS.from, STANDS.to);
    this.crowdOf([{ row, rows: 7, gangway: 25 }]);
    this.roof(roundAbout(0, 0, R, STANDS.from + 0.5, 0.95), 7);
    this.hills(0, 0, 286, 60);
    const draw = this.scoreboard(-150, 80, -194, 0.92);
    const lamps = this.model("floodlight", M.floodlight);
    for (const [m, stuff] of [
      [lamps.body, o.stock.satin],
      [lamps.glow!, o.stock.glow],
    ] as const) {
      const q = new Shoal(m, stuff, 4, m === lamps.body).into(o.into);
      this.keep(q.mesh);
      q.start();
      for (const a of [-2.52, -1.1, 0.42, 1.75])
        q.put(Math.cos(a) * 250, 0, Math.sin(a) * 250, a + Math.PI, 1);
      q.done();
    }

    // The cup, and whoever won it.
    const cup = this.group();
    cup.position.set(TROPHY.x, 0, TROPHY.z);
    cup.rotation.y = -2.9;
    this.mesh(this.model("cup", M.cup).body, o.stock.gold, cup);
    const asleep = this.thing("cupduck", M.cupduck, cup);
    this.mesh(this.model("pool", M.pool).body).position.set(POOL.x, 0, POOL.z);
    const water = this.mesh(
      this.model("poolwater", M.poolwater).body,
      o.stock.shiny
    );
    water.castShadow = false;
    const mill = this.group();
    mill.position.set(MILL.x, 0, MILL.z);
    mill.rotation.y = -3.9;
    mill.scale.setScalar(0.62);
    const sails = this.thing("sails", M.sails, mill);
    sails.position.set(13, 27, 0);
    // A ring for a wrestler: four posts and a rope would only get in the way.
    const flagstick = this.thing("holeflag", holeflag);
    flagstick.position.set(GREEN.x - 6, 0, GREEN.z - 4);

    const ball = this.thing("football", M.football);
    const snail = this.thing("snail", M.snail);
    snail.rotation.y = -Math.PI;
    const tape = this.thing("tape", tapeposts);
    tape.position.set(RACE.x1 - 4, 0, RACE.z);
    const ribbon = this.mesh(this.model("ribbon", ribbonOf).body);
    ribbon.position.copy(tape.position);
    // Up there, going round and round, for no reason.
    const blimp = this.thing("blimp", blimpOf);
    let score = 0;
    this.moves.push((_dt, t) => {
      asleep.position.set(0, 52.4 + 0.5 * Math.sin(t * 1.1), 0);
      asleep.scale.set(1, 1 + 0.06 * Math.sin(t * 1.1), 1);
      water.position.set(POOL.x, 3.6 + 0.16 * Math.sin(t * 2), POOL.z);
      water.rotation.y = t * 0.2;
      sails.rotation.x = t * 0.6;
      ball.position.set(p.ball.x, p.ball.y, p.ball.z);
      ball.quaternion.fromArray(p.ball.q);
      const go = Math.min(1, p.snailPace * 9);
      const x = RACE.x0 + (RACE.x1 - 5 - RACE.x0) * p.snail;
      const beat = t * (2 + 14 * go);
      snail.position.set(
        x,
        p.isHome ? Math.abs(Math.sin(t * 7)) * 2.4 : 0,
        RACE.z
      );
      snail.scale.set(
        1.25 + 0.1 * Math.sin(beat),
        1.25 - 0.07 * Math.sin(beat),
        1.25
      );
      ribbon.visible = !p.isHome;
      const a = t * 0.045;
      blimp.position.set(
        Math.cos(a) * 128,
        142 + 4 * Math.sin(t * 0.4),
        Math.sin(a) * 128
      );
      blimp.rotation.set(0.05 * Math.sin(t * 0.7), -a - Math.PI / 2, 0);
      if (p.goals !== score) {
        score = p.goals;
        draw(Math.min(99, score));
      }
    });
  }

  // ---- One: the goalposts

  private kick(): void {
    const { o, w } = this;
    const { goal, keeper } = w.kick!;
    this.floor("kick");
    this.crowdOf([{ row: roundAbout(0, 0, 138), rows: 6, gangway: 31 }]);
    this.roof(roundAbout(0, 0, 138, -0.9, 0.9), 6);

    const net = this.group();
    this.thing("goal", M.goal, net);
    const eyes = this.thing("peepers", M.peepers, net);
    const legs = this.keep(new Legs(o.stock, o.into, 4));

    const him = this.group();
    const body = this.thing("keeper", P.keeper, him);
    const giddy = this.thing("dizzy", P.dizzy, body);
    const [LIGHT, DARK] = [new Color(0xffb08a), new Color(0xe8562f)];
    const arms = this.keep(
      new Arms(
        8,
        o.stock.satin,
        (u, a) => {
          // Pale underneath, in spots.
          const k = Math.sin(a) < -0.55 && Math.sin(u * 60) > -0.2 ? 1 : 0;
          const c = k ? LIGHT : DARK;
          return [c.r, c.g, c.b];
        },
        (u) => 2.3 - 1.35 * u
      )
    );
    him.add(arms.mesh);
    const gloves = this.shoal("glove", P.glove, 8, him);
    const tips = Array.from({ length: 8 }, () => new Vector3(0, 4, 0));
    const [A, B, C] = [new Vector3(), new Vector3(), new Vector3()];
    let run = 0;
    this.moves.push((dt, t, s) => {
      net.position.set(goal.x, goal.up, goal.z);
      const go = Math.min(1, goal.pace / 30);
      run += dt * (3 + goal.pace * 0.34);
      net.position.y += go * 1.1 * Math.abs(Math.sin(run));
      net.rotation.set(0.1 * go * Math.sin(run), -goal.yaw, 0, "YXZ");
      eyes.visible = goal.up > 0.5;
      eyes.scale.setScalar(2 * smooth(0.5, 5, goal.up));
      eyes.position.set(0.2, 10.6, 0);
      legs.start();
      if (goal.up > 0.4) {
        const [c, si] = [Math.cos(goal.yaw), Math.sin(goal.yaw)];
        // It goes backwards: so do its feet.
        for (const [k, [u, v]] of [
          [0, -12],
          [0, 12],
          [-6, -12],
          [-6, 12],
        ].entries())
          legs.put(
            goal.x + c * u - si * v,
            net.position.y + 0.4,
            goal.z + si * u + c * v,
            goal.yaw,
            -run + (k % 3 === 0 ? 0 : Math.PI),
            go,
            1.5
          );
      }
      legs.done();

      const { mood, t: since } = keeper;
      const isOut = mood === 2;
      him.position.set(keeper.x, 0, keeper.z);
      him.rotation.y = -keeper.yaw;
      him.scale.setScalar(1.16);
      const hop = mood === 1 ? 2.6 * Math.abs(Math.sin(since * 5)) : 0;
      const flop = isOut ? smooth(0, 0.35, since) : 0;
      body.position.y =
        (6.6 + 0.35 * Math.sin(t * 2.4) + hop) * (1 - flop) + 2.2 * flop;
      body.scale.set(
        1 + 0.25 * flop,
        (1 + 0.05 * Math.sin(t * 2.4)) * (1 - 0.5 * flop),
        1 + 0.25 * flop
      );
      body.rotation.set(
        mood === 1 ? 0.24 * Math.sin(since * 5) : 0,
        0,
        0.5 * flop
      );
      giddy.visible = isOut;
      for (let i = 0; i < 8; i += 1) {
        const k = i % 4;
        const side = i < 4 ? -1 : 1;
        if (isOut) {
          const a = (i / 8) * TURN + 0.2;
          C.set(
            Math.cos(a) * 15,
            1 + 0.6 * Math.max(0, Math.sin(t * 9 + i * 2)),
            Math.sin(a) * 15
          );
        } else if (mood === 1)
          C.set(
            2 + 3 * Math.sin(since * 7 + k),
            k === 3
              ? 1 + hop
              : 17 - k * 3 + 3.5 * Math.sin(since * 10 + k * 1.4),
            side * (5 + k * 3 + 3 * Math.sin(since * 5 + k))
          );
        else
          C.set(
            4 + Math.sin(t * 2 + i),
            [18, 13, 7, 0.9][k] + (k < 3 ? 0.9 * Math.sin(t * 3 + i * 1.3) : 0),
            side * [6.5, 12, 14.5, 7][k]
          );
        tips[i].lerp(C, Math.min(1, dt * 9));
        const y = body.position.y;
        A.set(0.5, y - 1.6 * (1 - flop), side * (2 + 0.6 * (3 - k)));
        B.set(
          1.5,
          y - 2 + (3 - k) * 1.2 * (1 - flop),
          side * (7 + (k === 3 ? 0 : 3.4))
        );
        C.copy(tips[i]);
        C.x -= 1.5;
        C.y -= k === 3 ? -4.5 : 4.4 * (1 - flop) - 1.4 * flop;
        C.z += side * (k === 3 ? 0.5 : 2.4);
        arms.set(i, A, B, C, tips[i]);
      }
      arms.done();
      gloves.start();
      for (const e of arms.ends)
        gloves.putQ(e.at.x, e.at.y, e.at.z, e.way.toArray(), 1.15);
      gloves.done();
      if (isOut && Math.random() < dt * 5 && s.drive)
        o.specks.add({
          kind: "star",
          x: keeper.x + 8 * Math.cos(t * 4),
          y: 11,
          z: keeper.z + 8 * Math.sin(t * 4),
          size: 4,
          life: 0.6,
          color: GOLDEN,
        });
    });
  }

  // ---- Two: the hurdles

  private hurdles(): void {
    const { o, w } = this;
    const { list } = w.hurdles!;
    this.floor("hurdles", [280, 0], [1400, 700]);
    this.crowdOf(
      [{ row: alongX(-160, 740, -36, -1), rows: 6, gap: 0.16 }],
      false,
      0.9
    );
    const frames = this.shoal("hurdle", M.hurdle, 5);
    const eyes = this.shoal("peepers", M.peepers, 4);
    const legs = this.keep(new Legs(o.stock, o.into, 8));
    this.thing("house", P.house).position.set(TRACK.house, 0, 0);
    const ribbon = this.thing("tape", tapeposts);
    ribbon.position.set(TRACK.tape, 0, 0);
    ribbon.scale.set(1.4, 1.9, 1.7);
    this.moves.push((dt, t) => {
      frames.start();
      eyes.start();
      legs.start();
      frames.putAs(TRACK.tiny, 0, 0, Q.identity(), 0.3, 0.3, 0.6);
      list.forEach((h, i) => {
        const isUp = h.mode === 1;
        // Turned a little our way, so that we see their faces.
        const yaw = h.mode === 0 ? 0 : 0.62;
        const lift = isUp ? 3 + h.y : h.y;
        const lean = isUp ? -0.16 + 0.09 * Math.sin(t * 24 + i) : 0;
        E.set(0, -yaw, lean - (h.flat * Math.PI) / 2 + h.turn, "YXZ");
        Q.setFromEuler(E);
        const up = h.high / 6;
        frames.putAs(h.x, lift, h.z, Q, 1, up, 1);
        V.set(0.1, 6 * up, 0).applyQuaternion(Q);
        if (h.mode !== 0)
          eyes.putQ(
            h.x + V.x,
            lift + V.y,
            h.z + V.z,
            [Q.x, Q.y, Q.z, Q.w],
            1.25
          );
        if (!isUp) return;
        for (const k of [-1, 1])
          legs.put(
            h.x - Math.sin(yaw) * k * 5,
            lift + 0.4,
            h.z + Math.cos(yaw) * k * 5,
            0,
            t * 19 + i + (k > 0 ? Math.PI : 0),
            1.15,
            1.1
          );
      });
      frames.done();
      eyes.done();
      legs.done();
      if (Math.random() < dt * 4)
        o.specks.add({
          kind: "dust",
          x: TRACK.house - 3,
          y: 41,
          z: 8,
          vy: 9,
          vx: 3,
          size: 8,
          life: 2.4,
          grow: 1.4,
          color: SMOKE,
        });
    });
  }

  // ---- Three: the pins

  private bowl(): void {
    const { w } = this;
    const b = w.bowl!;
    this.floor("bowl", [100, 0], [700, 500]);
    this.crowdOf(
      [-1, 1].map((k) => ({
        row: alongX(-90, 232, k * 34, k),
        rows: 5,
        seat: [0x7a2f8f, 0x94409f],
      })),
      false
    );
    const tubes = this.shoal("tube", P.tube, 24);
    tubes.start();
    for (let x = -12; x < LANE.pit - 6; x += 20)
      for (const k of [-1, 1]) tubes.put(x, 0, k * (LANE.half + 6.6), 0);
    tubes.done();
    const gob = this.thing("mouth", P.mouth);
    gob.position.set(LANE.pit + 8, 0, 0);
    const pipe = this.thing("pipe", P.pipe);
    pipe.position.set(-12, 0, 0);
    // Nearly flat: she has to see over it.
    pipe.scale.y = 0.24;
    const calm = this.shoal("pin", M.pin(false), 10);
    const merry = this.shoal("pinlaugh", M.pin(true), 10);
    const [AXIS, UP] = [new Vector3(), new Vector3()];
    this.moves.push((_dt, t) => {
      calm.start();
      merry.start();
      for (const p of b.pins) {
        const isMerry = b.go === 3 && b.giggle > 0.25 && !p.isHit;
        AXIS.set(1, 0, 0);
        if (p.isHit) AXIS.set(Math.cos(p.way), 0, Math.sin(p.way));
        Q.setFromAxisAngle(AXIS, p.isHit ? p.tip : -p.tip);
        UP.set(0, 4.3, 0).applyQuaternion(Q);
        const mid = p.y + (p.isHit ? 4.3 * Math.abs(Math.cos(p.tip)) : UP.y);
        (isMerry ? merry : calm).putQ(
          p.x - (p.isHit ? UP.x : 0),
          p.isHit ? mid - UP.y : p.y,
          p.z - (p.isHit ? UP.z : 0),
          [Q.x, Q.y, Q.z, Q.w]
        );
      }
      calm.done();
      merry.done();
      // He licks his lips, and swallows.
      const gulp = b.backT >= 0 ? Math.exp(-b.backT * 3) : 0;
      gob.scale.set(
        1,
        1 + 0.012 * Math.sin(t * 1.4) - 0.1 * gulp,
        1 + 0.08 * gulp
      );
    });
  }

  // ---- Four: the hole

  private golf(): void {
    const { w } = this;
    const g = w.golf!;
    this.floor("golf", [0, 0], [700, 700]);
    this.mesh(this.model("walls", walls).body);
    const mill = this.group();
    mill.position.set(0, 0, -1);
    mill.rotation.y = -Math.PI / 2;
    this.thing("windmill", M.parkModels.windmill, mill);
    const sails = this.thing("sails", M.sails, mill);
    sails.position.set(14, 27, 0);
    const pit = this.thing("hole", P.hole);
    pit.castShadow = false;
    const mole = this.thing("mole", P.mole);
    const heaps = this.shoal("heap", P.heap, 18);
    const wood = this.shoal("tree", M.tree, 40);
    const roll = dice(0.61);
    wood.start();
    for (let i = 0; i < 40; i += 1) {
      const z = 130 - i * 7.4;
      const side = i % 2 ? 1 : -1;
      const near = z < 0 ? 80 : 44;
      wood.put(
        side * (near + 40 * roll()),
        0,
        z,
        roll() * TURN,
        0.7 + 0.5 * roll()
      );
    }
    wood.done();
    // Everybody follows the ball, as they do.
    const fans = this.shoal("gnome", plainGnome, 30);
    const seats: [number, number][] = [];
    for (let i = 0; i < 7; i += 1)
      for (const k of [-1, 1]) seats.push([k * 28.5, 88 - i * 11]);
    for (let i = 0; i < 14; i += 1) {
      const a = 0.35 + (i / 13) * (TURN - 0.7) + TURN / 4;
      seats.push([Math.cos(a) * 68, COURSE.green.z + Math.sin(a) * 68]);
    }
    this.moves.push((_dt, t, s) => {
      sails.rotation.x = g.sails;
      pit.position.set(g.hole.x, 0, g.hole.z);
      mole.position.set(
        g.hole.x,
        -9 + 11 * g.mole + 0.3 * Math.sin(t * 17) * g.mole,
        g.hole.z - 1.5
      );
      mole.visible = g.mole > 0.02;
      // Face up, for us; and an eye on her.
      const { drive: d } = s;
      const look = Math.atan2(d.z - g.hole.z, d.x - g.hole.x);
      mole.rotation.set(0, -TURN / 4 + 0.5 * Math.cos(look), 0.75, "YXZ");
      mole.scale.setScalar(1.15);
      heaps.start();
      for (const h of g.heaps)
        if (Math.hypot(h.x - g.hole.x, h.z - g.hole.z) > 8.6)
          heaps.put(
            h.x,
            0,
            h.z,
            h.t * 7,
            Math.min(1, (s.land!.t - h.t) * 5) * 0.9
          );
      heaps.done();
      fans.start();
      seats.forEach(([x, z], i) => {
        const up = w.cheer > 0.6 ? 2.4 * Math.abs(Math.sin(t * 8 + i)) : 0;
        fans.put(x, up, z, Math.atan2(d.z - z, d.x - x), 1.35);
      });
      fans.done();
    });
  }

  // ---- Five: the tower

  private dive(): void {
    const { o, w } = this;
    const v = w.dive!;
    this.floor("dive", [40, 0], [900, 900]);
    this.crowdOf(
      [{ row: roundAbout(44, 0, 190), rows: 5, size: 2.4 }],
      true,
      0
    );
    this.mesh(this.keep(spiral()), o.stock.satin);
    this.thing("core", core);
    const top = this.thing("topping", P.topping);
    top.position.y = TOWER.high - 0.3;
    // Everybody who lives in it comes to the window.
    const tenants = this.shoal("toyduck", M.toyduck, 16);
    const windows = Array.from({ length: 13 }, (_, i) => {
      const at = 0.5 + i * 0.98;
      const u = roadAtRound(at);
      const r = Math.hypot(u.x, u.z) - TOWER.wide / 2 - 2.6;
      return { at, a: u.a, x: Math.cos(u.a) * r, y: u.y, z: Math.sin(u.a) * r };
    });
    const frames = this.shoal("porthole", porthole, 16);
    frames.start();
    for (const o of windows) frames.put(o.x, o.y + 6.4, o.z, o.a);
    frames.done();
    const plank = this.mesh(
      this.keep(P.boardShape(TOWER.board + 6, TOWER.boardWide)().body)
    );
    plank.frustumCulled = false;
    const at = plank.geometry.getAttribute("position") as BufferAttribute;
    const flat = Float32Array.from(at.array);
    plank.position.y = TOWER.high;

    const bath = this.group();
    this.mesh(this.model("pool", M.pool).body, undefined, bath);
    const water = this.mesh(
      this.model("poolwater", M.poolwater).body,
      o.stock.shiny,
      bath
    );
    water.castShadow = false;
    bath.scale.set(1.24, 1.1, 1.24);
    const legs = this.keep(new Legs(o.stock, o.into, 6));
    const judges = this.shoal("judge", P.judge, 3);
    const cards = ["10", "10", "WET"].map((say) => {
      const map = this.keep(
        painted(256, 192, (c) => {
          c.fillStyle = "#fffaf0";
          c.fillRect(0, 0, 256, 192);
          c.strokeStyle = "#d3202c";
          c.lineWidth = 14;
          c.strokeRect(10, 10, 236, 172);
          c.fillStyle = "#14181e";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.font = `${say.length > 2 ? 92 : 128}px ${o.font}`;
          c.fillText(say, 128, 100);
        })
      );
      const card = this.mesh(
        this.keep(new PlaneGeometry(9, 6.75).rotateY(Math.PI / 2)),
        this.keep(new MeshStandardMaterial({ map, roughness: 0.7, side: 2 }))
      );
      return card;
    });
    let run = 0;
    let bent = -1;
    const seats = [-13, 0, 13].map((k) => new Vector3(138, 0, k));
    this.moves.push((dt, t) => {
      if (Math.abs(v.bend - bent) > 0.01) {
        bent = v.bend;
        // On the way back up it flaps.
        const by = v.mode > 1 ? bent * Math.cos(v.t * 21) : bent;
        for (let i = 0; i < at.count; i += 1) {
          const u = Math.max(0, flat[i * 3] / TOWER.board);
          at.setY(i, flat[i * 3 + 1] - by * u * u);
        }
        at.needsUpdate = true;
      }
      tenants.start();
      windows.forEach((o, i) => {
        const up =
          v.mode === 0 ? Math.exp(-(((v.round - o.at) * 1.5) ** 2)) : 0;
        if (up < 0.03) return;
        const out = -5 + 6.4 * up;
        tenants.put(
          o.x + Math.cos(o.a) * out,
          o.y + 3.6 + 0.5 * Math.sin(t * 9 + i),
          o.z + Math.sin(o.a) * out,
          o.a + 0.5 * Math.sin(t * 3 + i),
          0.72
        );
      });
      tenants.done();
      const { pool } = v;
      const go = Math.min(1, pool.pace / 40);
      run += dt * 17 * go;
      bath.position.set(
        pool.x,
        pool.lift + 0.5 * go * Math.abs(Math.sin(run)),
        pool.z
      );
      bath.rotation.set(0.05 * go * Math.sin(run), 0, 0);
      // Most of it is over the judges now.
      const out = v.mode === 3 ? smooth(0, 0.2, v.t) : 0;
      water.position.y = 3.9 - 2.7 * out + 0.14 * Math.sin(t * 3);
      water.rotation.y = t * 0.2;
      legs.start();
      if (pool.lift > 0.3)
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * TURN + 0.3;
          legs.put(
            pool.x + Math.cos(a) * 10,
            bath.position.y + 1,
            pool.z + Math.sin(a) * 10,
            pool.yaw,
            run + i * 1.7,
            go,
            1.2
          );
        }
      legs.done();
      judges.start();
      cards.forEach((card, i) => {
        const seat = seats[i];
        // They shuffle after it, chairs and all; and then the cards go up.
        V.set(pool.x + 34, 0, pool.z + (i - 1) * 11);
        const off = V.distanceTo(seat);
        seat.lerp(V, Math.min(1, dt * (v.mode === 3 ? 6 : 2.4)));
        const hop = Math.min(1, off / 5) * 2.2 * Math.abs(Math.sin(t * 13 + i));
        const yaw = Math.atan2(pool.z - seat.z, pool.x - seat.x);
        judges.put(seat.x, hop, seat.z, yaw, 0.9);
        const up =
          v.mode === 3 ? smooth(0.5 + i * 0.35, 0.75 + i * 0.35, v.t) : 0;
        card.visible = up > 0.02;
        const [c, si] = [Math.cos(yaw), Math.sin(yaw)];
        card.position.set(seat.x + c * 3.4, hop + 8.2, seat.z + si * 3.4);
        card.rotation.y = -yaw;
        card.scale.set(1, up, 1);
      });
      judges.done();
    });
  }

  // ---- Six: the duck

  private sumo(): void {
    const { w } = this;
    const { duck } = w.sumo!;
    this.floor("sumo");
    this.crowdOf([
      { row: roundAbout(0, 0, 84, Math.PI * 0.93, Math.PI * 2.07), rows: 6 },
    ]);
    const him = this.group();
    this.thing("sulker", M.sulker, him);
    const jaw = this.thing("jaw", M.jaw, him);
    const ref = this.thing("referee", M.referee);
    const kerb = this.thing("rope", rope);
    kerb.position.y = MAT.high - 0.4;
    this.moves.push((_dt, t, s) => {
      him.position.set(duck.x, duck.y, duck.z);
      him.rotation.set(
        0.07 * duck.wobble * Math.sin(t * 19),
        -duck.yaw,
        duck.pitch,
        "YXZ"
      );
      const q =
        duck.quack > 0 ? Math.sin(Math.min(1, duck.quack / 0.6) * Math.PI) : 0;
      const sq = 1 + 0.13 * duck.wobble * Math.sin(t * 24) + 0.09 * q;
      const breath = 1 + 0.015 * Math.sin(t * 2.2);
      him.scale.set(
        (duck.size * breath) / Math.sqrt(sq),
        duck.size * sq,
        (duck.size * breath) / Math.sqrt(sq)
      );
      jaw.position.set(7.4, 12.5 - 0.5 * q, 0);
      jaw.rotation.z = -0.1 - 0.75 * q;
      const { drive: d } = s;
      // The referee keeps out of it.
      const isOut = duck.off >= 0;
      ref.position.set(
        -20,
        MAT.high + (isOut ? 3 * Math.abs(Math.sin(t * 8)) : 0),
        -24
      );
      ref.scale.setScalar(2);
      ref.rotation.y = -Math.atan2(d.z + 24, d.x + 20);
    });
  }

  update(dt: number, t: number, s: Session): void {
    const { drive: d } = s;
    this.stands?.update(t, d.x, d.z, this.w.cheer, this.near);
    for (const move of this.moves) move(dt, t, s);
  }
  dispose(): void {
    for (const x of this.bin) x.dispose();
  }
}
const V2 = new Color();
const GOLDEN = new Color(0xffd23a);
const SMOKE = new Color(0xf6f1ea);

// ---- Shapes only wanted here

const pennant = fun(
  (s) => {
    s.add(drum(0.2, 0.2, 9, 6), 0xf4ead2, [0, 0, 0]);
    s.add(soft(6, 3.4, 0.3, 0.1), red, [3.2, 2.6, 0]);
    s.add(soft(3, 1.7, 0.3, 0.1), yellow, [6.4, 2.6, 0]);
  },
  { grain: 0 },
  true
);
const scoreframe = fun(
  (s) => {
    s.add(soft(2.4, 32, 60, 0.8), 0x24405c, [0, 0, 0]);
    s.add(soft(3, 2, 62, 0.8), yellow, [0, 17, 0]);
    for (const z of [-20, 20]) s.add(soft(2, 90, 2, 0.4), navy, [-1.4, -60, z]);
  },
  M.BIG,
  true
);
const holeflag = fun((s) => {
  s.add(drum(0.25, 0.25, 16, 7), white, [0, 8, 0]);
  s.add(soft(5, 3, 0.3, 0.1), red, [2.6, 14, 0]);
});
/** A round window, looking along +x. */
const porthole = fun(
  (s) => {
    s.add(drum(3.3, 3.3, 5, 20), 0x10141c, [-1.5, 0, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(hoop(3.5, 0.6, 22, 7).rotateY(Math.PI / 2), yellow, [1, 0, 0]);
  },
  { grain: 0 },
  true
);
/** Posts either side of a track, the way along x. */
const tapeposts = fun((s) => {
  for (const z of [-9, 9]) {
    s.add(drum(0.5, 0.5, 13, 9), M.bands(red, white, 2), [0, 6.5, z]);
    s.add(crisp(drum(1.6, 1.8, 0.8, 12)), navy, [0, 0.4, z]);
  }
  M.bar(s, 1, 3, 20, 9, navy, cream, [0, 13.6, 0]);
});
const ribbonOf = fun(
  (s) => {
    s.add(soft(0.2, 0.9, 17.6, 0.05), red, [0, 4.4, 0]);
  },
  { grain: 0 },
  true
);
/** Somebody's idea of an airship. */
const blimpOf = (): LandModel => {
  const body = M.toyduck().body.clone();
  body.scale(4.4, 4.4, 4.4);
  const car = fun(
    (s) => {
      s.add(soft(13, 5, 7, 1.2), 0x24405c, [0, -3.4, 0]);
      s.add(soft(11, 1.8, 7.3, 0.4), 0xffe9a8, [0, -2.8, 0]);
      for (const z of [-1, 1])
        s.add(hoop(2.4, 0.4, 14, 6).rotateY(Math.PI / 2), red, [-6, -3, z * 6]);
    },
    M.BIG,
    true
  )().body;
  return { body: weld([body, car]) };
};
/** Round the edge of the mat. */
const rope = fun(
  (s) => {
    s.add(
      hoop(MAT.r - 0.4, 1.1, 90, 9).rotateX(Math.PI / 2),
      M.wedges(cream, 0xd8b878, 40)
    );
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TURN + TURN / 8;
      s.add(
        drum(1.7, 1.7, 7, 14),
        [red, teal, yellow, white][i],
        [Math.cos(a) * MAT.r, 0.5, Math.sin(a) * MAT.r],
        1,
        [Math.PI / 2, 0, a]
      );
    }
  },
  { cell: 2, grain: 0.05 },
  true
);

/** A kerb all the way round the golf, on just the outside of the grass. */
const walls = fun((s) => {
  const { half, from, to, door, green } = COURSE;
  const brick = M.bands(0xc9502c, 0xf6ead2, 4.5, 0);
  const wall = (x0: number, z0: number, x1: number, z1: number) => {
    const long = Math.hypot(x1 - x0, z1 - z0) + 1.6;
    s.add(
      soft(long, 2.6, 2, 0.5),
      brick,
      [(x0 + x1) / 2, 1.1, (z0 + z1) / 2],
      1,
      [0, -Math.atan2(z1 - z0, x1 - x0), 0]
    );
  };
  const e = 1;
  wall(-half - e, to, -half - e, from + e);
  wall(half + e, to, half + e, from + e);
  wall(-half - e, from + e, half + e, from + e);
  for (const k of [-1, 1]) wall(k * (half + e), to - e, k * (door + 6), to - e);
  const n = 46;
  const gap = Math.asin((door + 1) / green.r);
  for (let i = 0; i < n; i += 1) {
    const a = TURN / 4 + gap + (i / n) * (TURN - 2 * gap);
    const b = TURN / 4 + gap + ((i + 1) / n) * (TURN - 2 * gap);
    const r = green.r + e;
    wall(
      Math.cos(a) * r,
      green.z + Math.sin(a) * r,
      Math.cos(b) * r,
      green.z + Math.sin(b) * r
    );
  }
}, M.BIG);

/** The road up the tower: a ribbon with a kerb on either side. */
function spiral(): BufferGeometry {
  const n = 150;
  const [r0, r1] = [-0.9, TOWER.round + 0.12];
  const half = TOWER.wide / 2;
  /** Across it: how far in or out, and how far up. */
  const line: readonly (readonly [number, number, number])[] = [
    [-half - 0.9, -1.6, white],
    [-half - 0.9, 1.7, white],
    [-half, 1.7, white],
    [-half, 0, -1],
    [half, 0, white],
    [half, 1.7, white],
    [half + 0.9, 1.7, white],
    [half + 0.9, -1.6, 0xd8a24a],
    [-half - 0.9, -1.6, 0],
  ];
  const p: number[] = [];
  const c: number[] = [];
  const hue = new Color();
  const at = (i: number, k: number) => {
    const u = roadAtRound(r0 + ((r1 - r0) * i) / n);
    const r = Math.hypot(u.x, u.z) + line[k][0];
    const y = Math.min(u.y, TOWER.high - 0.35);
    return [Math.cos(u.a) * r, y + line[k][1], Math.sin(u.a) * r];
  };
  for (let i = 0; i < n; i += 1)
    for (let k = 0; k + 1 < line.length; k += 1) {
      const own = line[k][2];
      const isKerb = own === white;
      hue.set(
        own < 0
          ? Math.floor(i / 5) % 2
            ? 0x12a29c
            : 0x0e8f8a
          : isKerb && Math.floor(i / 2) % 2
            ? red
            : own
      );
      const q = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)];
      for (const j of [0, 2, 1, 0, 3, 2]) {
        p.push(...q[j]);
        c.push(hue.r, hue.g, hue.b);
      }
    }
  const g = solid([], []);
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  g.computeVertexNormals();
  return g;
}
/** What it goes round: a helter-skelter, or it was once. */
const core = fun((s) => {
  const line: [number, number][] = [[0, 0]];
  for (let i = 0; i <= 14; i += 1) {
    const u = i / 14;
    line.push([
      TOWER.r - (TOWER.step * TOWER.round * u) / TURN - TOWER.wide / 2 - 0.6,
      u * (TOWER.high - 2),
    ]);
  }
  line.push([0, TOWER.high - 2]);
  s.add(crisp(lathe(line, 28)), M.wedges(red, cream, 7));
}, M.BIG);
