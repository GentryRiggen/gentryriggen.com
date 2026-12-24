import {
  BoxGeometry,
  CapsuleGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TUB } from "@/lib/shipwreck/bath/tub";
import type { WaterUniforms } from "./look";
import { FONT, miniShip, Painter, painted, picture, type At } from "./paint";

/** The bathroom round the tub (1.71), all made in code. In cm, the full
 *  bath's water at y = 0; the floor is at `FLOOR_Y`. */
export const FLOOR_Y = -46;
const BACK_Z = -46;
const LEFT_X = -76;
const RIGHT_X = 205;
const FRONT_Z = 245;

const NAVY = "#1c3557";
const RED = "#e5484d";

const round = (w: number, h: number, d: number, r = 0.8) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, Math.min(w, h, d) * 0.45));
const ball = () => new SphereGeometry(1, 24, 16);

/** Glossy square tiles with pale grout, a coloured one here and there and a
 *  row of waves; or the floor's checks. */
function tileMaterial(isFloor: boolean): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: isFloor ? 0.4 : 0.22,
  });
  const size = isFloor ? "20.0" : "13.0";
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vTile;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvTile = position.xy / ${size};`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vTile;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec2 c = floor(vTile);
  vec2 f = abs(fract(vTile) - 0.5);
  float aa = fwidth(vTile.x) + fwidth(vTile.y);
  float grout = smoothstep(0.47 - aa, 0.475 + aa, max(f.x, f.y));
  float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
${
  isFloor
    ? `  float check = mod(c.x + c.y, 2.0);
  vec3 tile = mix(vec3(0.96, 0.87, 0.73), vec3(0.88, 0.71, 0.53), check) * (0.96 + 0.08 * h);
  vec3 line = vec3(0.98, 0.94, 0.87);`
    : `  vec3 tile = mix(vec3(0.53, 0.82, 0.84), vec3(0.62, 0.88, 0.89), h);
  if (h > 0.93) tile = vec3(0.98, 0.72, 0.38);
  else if (h < 0.07) tile = vec3(0.96, 0.56, 0.6);
  // One row all the way round is the sea.
  if (abs(c.y - 1.0) < 0.5) {
    vec2 p = fract(vTile);
    float crest = 0.5 + 0.2 * sin(p.x * 12.566);
    tile = mix(vec3(0.1, 0.33, 0.56), vec3(0.93, 0.98, 0.98), smoothstep(crest - 0.02 - aa, crest + 0.02 + aa, p.y));
    tile = mix(tile, vec3(0.2, 0.55, 0.75), (1.0 - smoothstep(0.03, 0.06 + aa, abs(p.y - crest + 0.2))) * 0.9);
  }
  vec3 line = vec3(0.93, 0.95, 0.94);`
}
  diffuseColor.rgb = mix(tile, line, grout);
}`
      );
  };
  m.customProgramCacheKey = () => `shipwreck-bath-tiles-${isFloor}`;
  return m;
}

/** A label on the front of a bottle, bent round it. */
function label(
  r: number,
  tall: number,
  lines: readonly string[],
  color: string
): Mesh {
  const arc = 2.1;
  const m = picture(r * arc, tall, 24, (c, w, h) => {
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, w, h);
    c.fillStyle = color;
    c.fillRect(0, 0, w, h * 0.12);
    c.fillRect(0, h * 0.88, w, h * 0.12);
    lines.forEach((line, i) => {
      let size = h * 0.3;
      c.font = `800 ${size}px ${FONT}`;
      size = Math.min(size, (size * w * 0.86) / c.measureText(line).width);
      c.font = `800 ${size}px ${FONT}`;
      c.fillText(line, w / 2, (h * (i + 1)) / (lines.length + 1));
    });
  });
  m.geometry.dispose();
  m.geometry = new CylinderGeometry(r, r, tall, 20, 1, true, -arc / 2, arc);
  return m;
}

function bottles(room: Group): void {
  const p = new Painter().add(round(60, 2, 9), 0xffffff, [40, 21, -41.5]);
  const at = (x: number, color: number, tall: number, cap: number) => {
    const r = 3.4;
    const profile = [
      [0, 0],
      [r * 0.92, 0],
      [r, 0.6],
      [r, tall * 0.68],
      [r * 0.75, tall * 0.8],
      [1.3, tall * 0.86],
      [1.3, tall * 0.9],
    ].map(([a, b]) => new Vector2(a, b));
    p.add(new LatheGeometry(profile, 26), color, [x, 22, -41]);
    p.add(new CylinderGeometry(1.8, 1.8, tall * 0.13, 18), cap, [
      x,
      22 + tall * 0.95,
      -41,
    ]);
  };
  const shelf: [number, number, number, readonly string[], string][] = [
    [17, 0xff7a59, 16, ["ICEBERG", "fresh"], RED],
    [27, 0x7c5cdb, 21, ["BUBBLE", "TROUBLE"], "#7c5cdb"],
    [36.5, 0x33b28a, 14, ["SEA", "WEED"], "#1d8f6a"],
  ];
  for (const [x, color, tall, lines, ink] of shelf) {
    at(x, color, tall, 0xffffff);
    const l = label(3.46, tall * 0.42, lines, ink);
    l.position.set(x, 22 + tall * 0.36, -41);
    room.add(l);
  }
  p.add(round(9.4, 4.4, 6, 1.7), 0xffb3cf, [47.5, 24.2, -41]);
  p.add(round(9.5, 5, 6.5, 1.1), 0xffd64f, [60, 24.5, -41]);
  // Holes in the sponge.
  for (const [x, y] of [
    [57, 25.6],
    [59, 23.4],
    [61.4, 25.2],
    [63, 23.6],
    [58, 24.4],
  ])
    p.add(ball(), 0xe0a92c, [x, y, -37.75], [0.55, 0.45, 0.12]);
  const soap = picture(
    7.4,
    2.6,
    24,
    (c, w, h) => {
      c.fillStyle = "#c2477c";
      c.font = `900 ${h * 0.8}px ${FONT}`;
      c.fillText("S.O.S.", w / 2, h * 0.54);
    },
    true
  );
  soap.position.set(47.5, 24.2, -37.9);
  room.add(soap, p.mesh(painted(0.32)));
}

/** What somebody has drawn on the tiles with bath crayons. */
function crayons(): Mesh {
  const m = picture(
    58,
    9.6,
    16,
    (c) => {
      c.lineWidth = 0.55;
      const stroke = (color: string, path: () => void) => {
        c.strokeStyle = color;
        c.beginPath();
        path();
        c.stroke();
      };
      // The sun, with a face.
      stroke("#f59f00", () => {
        c.arc(4.6, 4.2, 2, 0, 7);
        for (let i = 0; i < 9; i += 1) {
          const a = (i / 9) * 6.28;
          c.moveTo(4.6 + Math.cos(a) * 2.7, 4.2 + Math.sin(a) * 2.7);
          c.lineTo(4.6 + Math.cos(a) * 3.7, 4.2 + Math.sin(a) * 3.7);
        }
      });
      stroke("#f59f00", () => {
        c.arc(4.6, 4.4, 0.9, 0.3, 2.8);
        c.moveTo(3.9, 3.6);
        c.lineTo(3.95, 3.7);
        c.moveTo(5.3, 3.6);
        c.lineTo(5.35, 3.7);
      });
      // Four funnels and a lot of smoke.
      stroke("#d6336c", () => {
        c.moveTo(11, 5.6);
        c.lineTo(29, 5.2);
        c.lineTo(26.8, 8.1);
        c.lineTo(12.6, 8.2);
        c.closePath();
        for (let i = 0; i < 6; i += 1) {
          c.moveTo(14.9 + i * 2.2, 6.8);
          c.arc(14.5 + i * 2.2, 6.8, 0.4, 0, 7);
        }
      });
      stroke("#1c7ed6", () => {
        for (let i = 0; i < 4; i += 1) {
          const x = 14 + i * 3;
          c.moveTo(x, 5.3);
          c.lineTo(x + 0.2, 2.9);
          c.lineTo(x + 1.4, 2.9);
          c.lineTo(x + 1.4, 5.3);
        }
      });
      stroke("#868e96", () => {
        c.moveTo(14.6, 2.3);
        for (let i = 0; i < 26; i += 1)
          c.lineTo(
            14.6 - i * 0.1 + Math.sin(i * 1.1) * 0.8,
            2.3 - i * 0.05 + Math.cos(i * 1.1) * 0.5
          );
      });
      stroke("#22b8cf", () => {
        c.moveTo(9.5, 8.7);
        for (let i = 0; i <= 60; i += 1)
          c.lineTo(9.5 + i * 0.4, 8.75 + Math.sin(i * 0.9) * 0.35);
      });
      // The iceberg, cross.
      stroke("#4263eb", () => {
        c.moveTo(32, 8.6);
        c.lineTo(34.2, 3.6);
        c.lineTo(35.8, 5.2);
        c.lineTo(37.4, 2);
        c.lineTo(40.6, 8.6);
        c.closePath();
        c.moveTo(35, 5.9);
        c.lineTo(36, 6.3);
        c.moveTo(38.3, 5.9);
        c.lineTo(37.3, 6.3);
        c.moveTo(35.8, 7.8);
        c.quadraticCurveTo(36.7, 7, 37.6, 7.8);
      });
      // A heart, and whose bath it is.
      stroke("#e64980", () => {
        c.moveTo(45.6, 8.2);
        c.bezierCurveTo(41.6, 5, 43.6, 2, 45.6, 4.2);
        c.bezierCurveTo(47.6, 2, 49.6, 5, 45.6, 8.2);
      });
      c.fillStyle = "#2f9e44";
      c.font = `900 3px "Comic Sans MS", "Chalkboard SE", ${FONT}`;
      c.fillText("OUR", 53.4, 3.4);
      c.fillText("BATH", 53.4, 6.9);
    },
    true
  );
  m.position.set(40, 14.6, BACK_Z + 0.12);
  return m;
}

/** No icebergs. The duck put it up. */
function noIcebergs(): Mesh {
  const m = picture(30, 21, 16, (c, w, h) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = RED;
    c.lineWidth = 1.1;
    c.strokeRect(0.9, 0.9, w - 1.8, h - 1.8);
    c.fillStyle = "#bfe6f7";
    c.beginPath();
    c.moveTo(4.6, 14.4);
    c.lineTo(7.2, 7);
    c.lineTo(9, 9);
    c.lineTo(10.6, 5.4);
    c.lineTo(13.4, 14.4);
    c.fill();
    c.beginPath();
    c.arc(9, 10.4, 6, 0, 7);
    c.moveTo(4.8, 6.2);
    c.lineTo(13.2, 14.6);
    c.stroke();
    c.fillStyle = NAVY;
    c.font = `900 3.3px ${FONT}`;
    c.fillText("NO", 21.8, 5.4);
    c.fillText("ICEBERGS", 21.8, 9.4, 11.6);
    c.font = `700 2.2px ${FONT}`;
    c.fillText("in the bath,", 21.8, 13.2, 11.6);
    c.fillText("thank you", 21.8, 16, 11.6);
  });
  m.position.set(12, 58, BACK_Z + 0.3);
  m.rotation.z = -0.03;
  return m;
}

function rules(): Mesh {
  const m = picture(104, 78, 8, (c, w, h) => {
    c.fillStyle = "#fff8e6";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = NAVY;
    c.lineWidth = 2;
    c.strokeRect(2.5, 2.5, w - 5, h - 5);
    c.fillStyle = RED;
    c.font = `900 12px ${FONT}`;
    c.fillText("BATH RULES", w / 2, 14);
    c.fillStyle = NAVY;
    c.font = `700 6.4px ${FONT}`;
    c.textAlign = "left";
    [
      "1. The duck is always right.",
      "2. All ships must sink at least once.",
      "3. No icebergs. (One iceberg.)",
      "4. Captains wash behind their ears.",
      "5. The cat is just looking.",
    ].forEach((line, i) => c.fillText(line, 9, 29 + i * 9.6, w - 16));
  });
  m.position.set(0, 52, FRONT_Z - 0.4);
  m.rotation.y = Math.PI;
  return m;
}

/** A lifebelt off the good ship Bathtub. */
function lifebelt(): Group {
  const g = new Group();
  const p = new Painter();
  for (let i = 0; i < 8; i += 1)
    p.add(
      new TorusGeometry(10, 2.7, 12, 10, Math.PI / 4),
      i % 2 ? 0xffffff : 0xe5484d,
      [0, 0, 0],
      [1, 1, 0.8],
      [0, 0, (i * Math.PI) / 4 - Math.PI / 8]
    );
  g.add(p.mesh(painted(0.5)));
  const words = picture(
    27,
    27,
    16,
    (c, w) => {
      c.translate(w / 2, w / 2);
      c.font = `900 2.7px ${FONT}`;
      const arc = (text: string, from: number, way: 1 | -1, color: string) => {
        c.fillStyle = color;
        [...text].forEach((ch, i) => {
          c.save();
          c.rotate(way * (from + i * 0.235));
          c.translate(0, -way * 10);
          c.fillText(ch, 0, 0);
          c.restore();
        });
      };
      c.strokeStyle = "rgba(255,255,255,0.92)";
      c.lineWidth = 3.4;
      c.beginPath();
      c.arc(0, 0, 10, 0, 7);
      c.stroke();
      arc("S.S.BATHTUB", -1.18, 1, NAVY);
      arc("SPLASH!", -0.72, -1, RED);
    },
    true
  );
  words.position.z = 2.3;
  g.add(words);
  g.position.set(100, 64, BACK_Z + 3);
  return g;
}

/** Everything standing about on the floor and the walls. */
function furniture(room: Group, back: Group, right: Group): void {
  const shiny = painted(0.22);
  const soft = painted(0.95);
  const metal = painted(0.18, undefined, 0.85);
  // The tiled ledge behind the tub, where a cat can sit.
  back.add(
    new Painter()
      .add(new BoxGeometry(146, 56, 7.5), 0xe9f3f3, [
        -3,
        TUB.rim + 0.7 - 28,
        BACK_Z + 3.4,
      ])
      .add(round(30, 1.6, 15), 0xffffff, [-40, 13.4, BACK_Z + 7.4])
      // Skirting.
      .add(new BoxGeometry(282, 7, 1.4), 0xffffff, [
        64,
        FLOOR_Y + 3.5,
        BACK_Z + 0.7,
      ])
      .add(new BoxGeometry(1.4, 7, 292), 0xffffff, [
        LEFT_X + 0.7,
        FLOOR_Y + 3.5,
        99,
      ])
      .add(new BoxGeometry(1.4, 7, 292), 0xffffff, [
        RIGHT_X - 0.7,
        FLOOR_Y + 3.5,
        99,
      ])
      .mesh(shiny)
  );

  // Golden feet under the tub.
  const feet = new Painter();
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      feet
        .add(
          ball(),
          0xe2ab3d,
          [sx * 42, -35, sz * 21],
          [4.4, 6, 4.4],
          [0, 0, sx * 0.3]
        )
        .add(ball(), 0xe2ab3d, [sx * 45.5, -43.4, sz * 23], [4.2, 2.8, 4.2]);
  // The towel rail, the shower's pipe, the paper's holder.
  feet
    .add(
      new CapsuleGeometry(0.9, 62, 6, 12),
      0xdfe7ea,
      [LEFT_X + 7, 52, 102],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    )
    .add(new BoxGeometry(7, 1.4, 1.4), 0xdfe7ea, [LEFT_X + 3.5, 52, 72])
    .add(new BoxGeometry(7, 1.4, 1.4), 0xdfe7ea, [LEFT_X + 3.5, 52, 132])
    .add(new CylinderGeometry(1, 1, 54, 14), 0xdfe7ea, [LEFT_X + 3, 53, 0])
    .add(
      new TorusGeometry(9, 1, 10, 20, Math.PI / 2),
      0xdfe7ea,
      [LEFT_X + 12, 80, 0],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    )
    .add(
      new CylinderGeometry(1, 1, 12, 14),
      0xdfe7ea,
      [LEFT_X + 18, 89, 0],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    )
    .add(
      new CylinderGeometry(1.6, 9, 4.4, 30),
      0xdfe7ea,
      [LEFT_X + 27, 85, 0],
      [1, 1, 1],
      [0, 0, 0.42]
    )
    .add(
      new CylinderGeometry(0.5, 0.5, 14, 10),
      0xdfe7ea,
      [127, -8, BACK_Z + 5],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
  room.add(feet.mesh(metal));

  // Towels: striped like a sailor's shirt, folded over the rail.
  const cloth = new Painter();
  const towel = (z: number, a: number, b: number) => {
    for (let i = 0; i < 9; i += 1)
      cloth.add(new BoxGeometry(2.6, 4.7, 24), i % 2 ? a : b, [
        LEFT_X + 7,
        51.6 - i * 4.7,
        z,
      ]);
    cloth.add(
      new CylinderGeometry(1.7, 1.7, 24, 14),
      b,
      [LEFT_X + 7, 53, z],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
  };
  towel(88, 0xffffff, 0x2563a8);
  towel(116, 0xffffff, 0xe5484d);
  // The bath mat's fringe, and a basket with a striped sock hanging out.
  cloth.add(round(84, 1.6, 44), 0x2563a8, [4, FLOOR_Y + 0.8, 74]);
  for (let i = 0; i < 7; i += 1)
    cloth.add(
      new CylinderGeometry(15 - (6 - i) * 0.35, 14.6 - (6 - i) * 0.35, 5, 26),
      i % 2 ? 0xd9a869 : 0xc8935a,
      [146, FLOOR_Y + 2.5 + i * 4.9, -26]
    );
  cloth
    .add(ball(), 0xffffff, [142, FLOOR_Y + 36, -27], [9, 5, 8])
    .add(ball(), 0x7cc5f0, [151, FLOOR_Y + 36, -24], [7, 4.4, 8]);
  for (let i = 0; i < 5; i += 1)
    cloth.add(round(5.4, 3, 2.2, 1), i % 2 ? 0xffffff : 0xe5484d, [
      141,
      FLOOR_Y + 34 - i * 2.7,
      -10.4,
    ]);
  cloth.add(round(8.6, 3.8, 2.4, 1.1), 0xe5484d, [
    142.8,
    FLOOR_Y + 20.6,
    -10.2,
  ]);
  room.add(cloth.mesh(soft));

  // The toy crate: more prints, waiting for their turn.
  const crate = new Painter();
  const WOOD = 0xe0b070;
  for (const y of [5, 14, 23]) {
    crate.add(round(46, 7.4, 2), WOOD, [104, FLOOR_Y + y, 27]);
    crate.add(round(46, 7.4, 2), WOOD, [104, FLOOR_Y + y, 57]);
    crate.add(round(2, 7.4, 30), WOOD, [81, FLOOR_Y + y, 42]);
    crate.add(round(2, 7.4, 30), WOOD, [127, FLOOR_Y + y, 42]);
  }
  crate.add(round(44, 2, 28), 0x9c6b3a, [104, FLOOR_Y + 12, 42]);
  miniShip(
    crate,
    0x18181b,
    0xffffff,
    0xe8a33d,
    [94, FLOOR_Y + 18, 36],
    2.1,
    [0, 0.3, 0.62]
  );
  miniShip(
    crate,
    0x1f6fe5,
    0x1f6fe5,
    0x1f6fe5,
    [110, FLOOR_Y + 19, 47],
    1.9,
    [0.2, 2.5, 0.75]
  );
  miniShip(
    crate,
    0x35b34a,
    0x35b34a,
    0x35b34a,
    [113, FLOOR_Y + 20, 34],
    1.6,
    [0, 1.2, 1.1]
  );
  miniShip(
    crate,
    0xff5fa8,
    0xff5fa8,
    0xff5fa8,
    [95, FLOOR_Y + 19, 50],
    1.6,
    [0, -0.8, 0.85]
  );
  // One that got away.
  miniShip(
    crate,
    0xffcf1c,
    0xffcf1c,
    0xffcf1c,
    [62, FLOOR_Y + 0.2, 98],
    2,
    [0, 0.7, 0]
  );
  // The toilet's paper, a stool and a plant that likes the steam.
  crate
    .add(
      new CylinderGeometry(4.6, 4.6, 9.4, 26),
      0xffffff,
      [127, -8, BACK_Z + 6],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    )
    .add(new BoxGeometry(9.2, 13, 0.3), 0xffffff, [127, -14.4, BACK_Z + 10.6])
    .add(new CylinderGeometry(11, 8, 20, 24), 0xe07a4c, [
      182,
      FLOOR_Y + 10,
      -22,
    ]);
  for (let i = 0; i < 13; i += 1) {
    const a = i * 2.4;
    const lean = 0.25 + (i % 4) * 0.2;
    crate.add(
      ball(),
      i % 2 ? 0x2f9e58 : 0x4cc274,
      [
        182 + Math.cos(a) * 24 * lean,
        FLOOR_Y + 42 - lean * 8,
        -22 + Math.sin(a) * 24 * lean,
      ],
      [4.4, 24 - lean * 8, 1.4],
      [Math.sin(a) * lean, -a, -Math.cos(a) * lean]
    );
  }
  // The door, with a porthole of its own.
  room.add(crate.mesh(painted(0.5)));
  const door = new Painter()
    .add(round(4, 176, 82, 1), 0xf7b267, [RIGHT_X - 1, FLOOR_Y + 88, 70])
    .add(round(5, 168, 72, 1), 0xfcd29b, [RIGHT_X - 2, FLOOR_Y + 87, 70])
    .add(
      new TorusGeometry(15, 2.4, 12, 36),
      0xe2ab3d,
      [RIGHT_X - 5, FLOOR_Y + 128, 70],
      [1, 1, 1],
      [0, Math.PI / 2, 0]
    )
    .add(
      new CylinderGeometry(15, 15, 1, 32),
      0x9edcf2,
      [RIGHT_X - 5, FLOOR_Y + 128, 70],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    )
    .add(ball(), 0xe2ab3d, [RIGHT_X - 7, FLOOR_Y + 78, 42], [3, 3, 3]);
  right.add(door.mesh(painted(0.5)));
}

/** `back` is what stands along the back wall: out of the way when the
 *  camera goes round behind it, like a doll's house. */
export function createRoom(): { root: Group; back: Group; right: Group } {
  const room = new Group();
  room.name = "bath-room";
  const back = new Group();
  back.name = "bath-back";
  const tiles = tileMaterial(false);
  const wall = (w: number, at: At, turn: number) => {
    const m = new Mesh(new PlaneGeometry(w, 338), tiles);
    m.position.set(...at);
    m.rotation.y = turn;
    m.receiveShadow = true;
    room.add(m);
  };
  const midX = (LEFT_X + RIGHT_X) / 2;
  const midZ = (BACK_Z + FRONT_Z) / 2;
  const y = FLOOR_Y + 169;
  wall(RIGHT_X - LEFT_X, [midX, y, BACK_Z], 0);
  wall(FRONT_Z - BACK_Z, [LEFT_X, y, midZ], Math.PI / 2);
  wall(FRONT_Z - BACK_Z, [RIGHT_X, y, midZ], -Math.PI / 2);
  wall(RIGHT_X - LEFT_X, [midX, y, FRONT_Z], Math.PI);
  const floor = new Mesh(
    new PlaneGeometry(RIGHT_X - LEFT_X, FRONT_Z - BACK_Z),
    tileMaterial(true)
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(midX, FLOOR_Y, midZ);
  floor.receiveShadow = true;
  back.add(crayons(), noIcebergs(), lifebelt());
  room.add(floor, rules(), back);
  bottles(back);
  const right = new Group();
  room.add(right);
  furniture(room, back, right);
  const mat = picture(74, 35, 10, (c, w, h) => {
    c.fillStyle = "#2b6cb0";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 1.2;
    c.setLineDash([2.6, 2.6]);
    c.strokeRect(2, 2, w - 4, h - 4);
    c.setLineDash([]);
    c.lineWidth = 1.9;
    c.beginPath();
    c.arc(12, 9.6, 2.2, 0, 7);
    c.moveTo(12, 12);
    c.lineTo(12, 26);
    c.moveTo(7.6, 15);
    c.lineTo(16.4, 15);
    c.moveTo(4.8, 20.4);
    c.quadraticCurveTo(6, 27.6, 12, 27.6);
    c.quadraticCurveTo(18, 27.6, 19.2, 20.4);
    c.stroke();
    c.fillStyle = "#ffffff";
    c.font = `900 11px ${FONT}`;
    c.fillText("ALL WET", 46, 13.4, 46);
    c.font = `700 5.6px ${FONT}`;
    c.fillText("wipe your flippers", 46, 24.6, 46);
  });
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(4, FLOOR_Y + 1.75, 74);
  room.add(mat);
  // Soft shadows under what the lamp's own shadows do not reach.
  const blobs = new Group();
  const shade = new MeshBasicMaterial({
    color: 0x6b4a2a,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  for (const [x, z, w, d] of [
    [104, 42, 29, 20],
    [96, -26, 19, 19],
    [146, -26, 19, 17],
    [182, -22, 14, 14],
    [62, 98, 17, 6],
    [0, 0, 60, 32],
  ]) {
    const b = new Mesh(new CircleGeometry(1, 36), shade);
    b.rotation.x = -Math.PI / 2;
    b.scale.set(w, d, 1);
    b.position.set(x, FLOOR_Y + 0.15, z);
    blobs.add(b);
  }
  room.add(blobs);
  return { root: room, back, right };
}

/** The porthole over the printer: the sea outside, by day and by night,
 *  and a steamer that goes by. */
export function createWindow(water: WaterUniforms): {
  root: Group;
  /** How far along the steamer is (−1 to 1). */
  steamer: { value: number };
} {
  const root = new Group();
  root.name = "bath-window";
  const steamer = { value: -0.35 };
  const view = new Mesh(
    new CircleGeometry(14.5, 48),
    new ShaderMaterial({
      uniforms: { uTime: water.uTime, uDay: water.uDay, uAt: steamer },
      vertexShader: `varying vec2 vP;
void main() { vP = position.xy / 14.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
uniform float uTime;
uniform float uDay;
uniform float uAt;
varying vec2 vP;
float box(vec2 p, vec2 c, vec2 h) {
  vec2 d = abs(p - c) - h;
  return 1.0 - smoothstep(0.0, 0.012, max(d.x, d.y));
}
float dot2(vec2 p, vec2 c, float r) { return 1.0 - smoothstep(r - 0.012, r + 0.012, distance(p, c)); }
void main() {
  vec2 p = vP;
  vec3 day = mix(vec3(0.72, 0.9, 0.98), vec3(0.2, 0.55, 0.9), smoothstep(-0.2, 1.0, p.y));
  vec3 night = mix(vec3(0.08, 0.12, 0.3), vec3(0.012, 0.018, 0.07), smoothstep(-0.2, 0.9, p.y));
  vec3 col = mix(night, day, uDay);
  // The sun, or the moon with a bite out of it, and stars.
  col = mix(col, vec3(1.0, 0.86, 0.35), dot2(p, vec2(0.45, 0.52), 0.16) * uDay);
  float moon = dot2(p, vec2(0.45, 0.52), 0.17) * (1.0 - dot2(p, vec2(0.53, 0.58), 0.15));
  col = mix(col, vec3(1.0, 0.97, 0.82), moon * (1.0 - uDay));
  vec2 g = floor(p * 9.0);
  float h = fract(sin(dot(g, vec2(41.3, 289.1))) * 9371.3);
  float star = dot2(fract(p * 9.0), vec2(0.3 + 0.4 * h, 0.7 - 0.4 * h), 0.07) * step(0.62, h);
  col += star * (1.0 - uDay) * step(-0.05, p.y) * (0.6 + 0.4 * sin(uTime * 3.0 + h * 40.0));
  // Clouds going by.
  for (int i = 0; i < 2; i++) {
    float f = float(i);
    float x = mod(uTime * 0.02 + f * 1.3, 3.0) - 1.5;
    vec2 c = vec2(x, 0.4 - f * 0.22);
    float cloud = max(dot2(p, c, 0.13), max(dot2(p, c + vec2(0.13, -0.03), 0.1), dot2(p, c - vec2(0.14, 0.03), 0.09)));
    col = mix(col, mix(vec3(0.14, 0.17, 0.32), vec3(1.0), uDay), cloud * 0.9);
  }
  // The steamer, with her smoke.
  float rock = 0.012 * sin(uTime * 1.7);
  vec2 s = p - vec2(uAt * 1.5, -0.13 + rock);
  vec3 hull = mix(vec3(0.02), vec3(0.1, 0.12, 0.16), uDay);
  float smoke = 0.0;
  for (int i = 0; i < 5; i++) {
    float f = fract(uTime * 0.16 + float(i) / 5.0);
    smoke = max(smoke, dot2(s, vec2(0.02 - f * 0.45, 0.24 + f * 0.24), 0.02 + 0.07 * f) * (1.0 - f));
  }
  col = mix(col, vec3(0.5) * (0.25 + 0.75 * uDay), smoke * 0.75);
  col = mix(col, vec3(0.95, 0.93, 0.87) * (0.2 + 0.8 * uDay), box(s, vec2(0.0, 0.07), vec2(0.18, 0.035)));
  col = mix(col, vec3(0.93, 0.42, 0.16) * (0.2 + 0.8 * uDay), max(box(s, vec2(-0.06, 0.16), vec2(0.022, 0.06)), box(s, vec2(0.05, 0.16), vec2(0.022, 0.06))));
  col = mix(col, hull, box(s + vec2(s.y * -0.5, 0.0), vec2(0.0, 0.0), vec2(0.27, 0.045)));
  float lamps = step(0.5, fract(s.x * 22.0)) * box(s, vec2(0.0, 0.07), vec2(0.16, 0.014));
  col = mix(col, vec3(1.0, 0.85, 0.4), lamps * (1.0 - uDay));
  // Two rows of sea.
  float back = -0.14 + 0.02 * sin(p.x * 9.0 + uTime);
  float front = -0.36 + 0.035 * sin(p.x * 6.0 - uTime * 1.2);
  vec3 sea = mix(vec3(0.02, 0.05, 0.14), vec3(0.08, 0.42, 0.66), uDay);
  col = mix(col, sea, 1.0 - smoothstep(back - 0.01, back + 0.01, p.y));
  col = mix(col, sea * 1.5, 1.0 - smoothstep(front - 0.01, front + 0.01, p.y));
  // Light on the glass.
  col += 0.12 * uDay * smoothstep(0.08, 0.0, abs(p.x + p.y * 0.6 + 0.55));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`,
    })
  );
  view.position.z = 0.6;
  const brass = new Painter().add(
    new TorusGeometry(15.6, 2, 14, 56),
    0xe2ab3d,
    [0, 0, 0.8],
    [1, 1, 0.8]
  );
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    brass.add(
      ball(),
      0xfff0c0,
      [Math.cos(a) * 15.7, Math.sin(a) * 15.7, 2.2],
      [0.85, 0.85, 0.5]
    );
  }
  root.add(view, brass.mesh(painted(0.25, undefined, 0.55)));
  root.position.set(-40, 62, BACK_Z);
  return { root, steamer };
}

/** The toilet: seat, lid (its own part, it bangs) and tank. */
export function createToilet(): { root: Group; lid: Mesh } {
  const root = new Group();
  root.name = "bath-toilet";
  const china = painted(0.14);
  const WHITE = 0xfafdfd;
  const bowl = [
    [0, 0],
    [7.5, 0],
    [7, 4],
    [6, 10],
    [8, 17],
    [12.4, 23],
    [13, 27],
    [12.2, 28],
    [9.6, 27.4],
    [8.6, 23],
    [4, 17],
    [0, 16],
  ].map(([a, b]) => new Vector2(a, b));
  root.add(
    new Painter()
      .add(new LatheGeometry(bowl, 40), WHITE, [0, 0, 0], [1, 1, 1.18])
      .add(
        new TorusGeometry(10.8, 1.7, 10, 40),
        0xffb84d,
        [0, 29, 0],
        [1, 1.18, 0.7],
        [Math.PI / 2, 0, 0]
      )
      .add(round(27, 23, 11, 2.4), WHITE, [0, 43, -14.5])
      .add(round(29, 3, 13, 1.2), WHITE, [0, 55.5, -14.5])
      .add(new CylinderGeometry(2.4, 2.4, 1.6, 22), 0x7cc5f0, [0, 57.4, -14.5])
      .add(new CylinderGeometry(9, 9, 0.4, 30), 0x5ec5dd, [0, 22, 0])
      .mesh(china)
  );
  const lid = new Painter()
    .add(
      new CylinderGeometry(12.2, 12.2, 1.6, 40),
      0xffb84d,
      [0, 0.8, 12.6],
      [1, 1, 1.12]
    )
    .add(ball(), 0xffffff, [-3.6, 1.8, 14], [1.5, 0.3, 2])
    .add(ball(), 0xffffff, [3.6, 1.8, 14], [1.5, 0.3, 2])
    .add(ball(), 0x15202b, [-3.4, 2.1, 14.7], [0.7, 0.2, 1])
    .add(ball(), 0x15202b, [3.8, 2.1, 14.7], [0.7, 0.2, 1])
    .mesh(china);
  lid.position.set(0, 30, -11.5);
  root.add(lid);
  root.position.set(96, FLOOR_Y, -23);
  return { root, lid };
}

/** The lamp's cord, with a ring to pull. */
export function createCord(): Mesh {
  const m = new Painter()
    .add(new CylinderGeometry(0.28, 0.28, 130, 8), 0xffffff, [0, 65, 0])
    .add(ball(), 0xe5484d, [0, 0, 0], [1.5, 1.8, 1.5])
    .add(new TorusGeometry(3, 0.7, 10, 28), 0xe5484d, [0, -4.4, 0])
    .mesh(painted(0.4));
  m.position.set(76, 45, -40);
  return m;
}

/** Stars stuck on the tiles, seen only when the light is off. */
export function createStars(): {
  mesh: InstancedMesh;
  glow: MeshBasicMaterial;
} {
  const s = new Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 0.45 : 1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const glow = new MeshBasicMaterial({
    color: 0xb9ff9a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const N = 90;
  const mesh = new InstancedMesh(new ShapeGeometry(s), glow, N);
  mesh.frustumCulled = false;
  const m = new Matrix4();
  const turn = new Matrix4();
  for (let i = 0; i < N; i += 1) {
    const u = (i * 0.618034) % 1;
    const v = (i * 0.754878 + 0.13) % 1;
    const size = 1 + ((i * 7) % 5) * 0.42;
    const isBack = i % 3 !== 0;
    m.makeScale(size, size, size);
    turn.makeRotationZ(i);
    m.premultiply(turn);
    if (isBack) m.setPosition(LEFT_X + 6 + u * 200, 36 + v * 96, BACK_Z + 0.35);
    else {
      turn.makeRotationY(Math.PI / 2);
      m.premultiply(turn);
      m.setPosition(LEFT_X + 0.35, 30 + v * 100, BACK_Z + 8 + u * 190);
    }
    mesh.setMatrixAt(i, m);
  }
  return { mesh, glow };
}
