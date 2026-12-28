import {
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import {
  REVENGE_FLAG,
  SKULL,
  SKULL_HOLES,
} from "@/components/shipwreck/model/revengeRecipe";

/**
 * Her black flag, waving: a plain skull (ours; nobody knows what
 * Blackbeard's looked like). In place of her model's still one while she is
 * on the stage: a child of her model, so it leans with her.
 */

const NX = 22;
const NY = 8;

function flagPicture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 338;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = "#0d0d10";
  g.fillRect(0, 0, c.width, c.height);
  // Worn weave.
  for (let i = 0; i < 1500; i += 1) {
    const s = Math.sin(i * 127.1) * 43758.5453;
    const q = Math.sin(i * 311.7) * 43758.5453;
    g.fillStyle = `rgba(255,255,255,${0.012 + 0.02 * (s - Math.floor(s))})`;
    g.fillRect(
      (s - Math.floor(s)) * c.width,
      (q - Math.floor(q)) * c.height,
      26,
      1
    );
  }
  const k = c.height * 0.64;
  const draw = (pts: readonly (readonly [number, number])[]) => {
    g.beginPath();
    pts.forEach(([x, y], i) => {
      const px = c.width / 2 + x * k;
      const py = c.height / 2 - y * k;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.closePath();
    g.fill();
  };
  g.fillStyle = "#ece6d6";
  draw(SKULL);
  g.fillStyle = "#0d0d10";
  for (const h of SKULL_HOLES) draw(h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export interface WavingFlag {
  mesh: Mesh;
  /** Its shape at a wall second; `amount` 0 hangs it out still. */
  wave(now: number, amount: number): void;
  dispose(): void;
}

export function wavingFlag(): WavingFlag {
  const { fly, hoist, at, dir } = REVENGE_FLAG;
  const geometry = new PlaneGeometry(fly, hoist, NX, NY);
  geometry.translate(fly / 2, -hoist / 2, 0);
  const map = flagPicture();
  const material = new MeshStandardMaterial({
    map,
    color: map ? 0xffffff : 0x0d0d10,
    roughness: 0.95,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "revenge-flag";
  mesh.position.set(at[0], at[2], -at[1]);
  // Its fly downwind: her frame's (x, y) is three's (x, −z).
  mesh.rotation.y = Math.atan2(dir[1], dir[0]);
  const pos = geometry.getAttribute("position");
  const rest = (pos.array as Float32Array).slice();
  return {
    mesh,
    wave(now, amount) {
      for (let i = 0; i < pos.count; i += 1) {
        const x = rest[i * 3];
        const y = rest[i * 3 + 1];
        const u = Math.max(0, x / fly);
        const p = u * 7.2 - now * 5.4 + y * 0.5;
        const z =
          amount *
          u ** 0.8 *
          (0.34 * Math.sin(p) + 0.12 * Math.sin(p * 2.1 + 1));
        const sag = -0.22 * u * u + amount * 0.07 * u * Math.sin(p * 0.6 + 2);
        pos.setXYZ(i, x - amount * 0.16 * u * u, y + sag, z);
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      map?.dispose();
    },
  };
}
