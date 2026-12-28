import {
  BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
} from "three";

/**
 * The rest of the kraken, down in the dark under her where only the
 * underwater camera goes: a mantle the size of a house, the root its arms
 * come from, and two eyes with a dim shine in them. Its middle is where the
 * arms begin; its mantle hangs below.
 */
export function krakenBody(): {
  group: Group;
  eyes: MeshBasicMaterial;
  dispose: () => void;
} {
  const group = new Group();
  group.name = "kraken-body";
  const line: Vector2[] = [];
  for (let i = 0; i <= 22; i += 1) {
    const u = i / 22;
    // From the root of its arms (u 0) down to the mantle's tip.
    const r =
      u < 0.2
        ? 2.9 + 0.7 * Math.sin((u / 0.2) * Math.PI)
        : 5.6 * Math.sin(Math.PI * Math.min(1, 0.22 + (u - 0.2) * 0.98)) ** 0.8;
    line.push(new Vector2(Math.max(0.02, r), 1.6 - u * 21));
  }
  line.reverse();
  const skin = new LatheGeometry(line, 26);
  // Lumpy, blotched.
  const p = skin.getAttribute("position") as BufferAttribute;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n =
      Math.sin(x * 1.3 + y * 0.7) * Math.sin(z * 1.1 - y * 0.9) * 0.5 +
      Math.sin(x * 2.9 - z * 2.3 + y) * 0.25;
    p.setXYZ(i, x * (1 + n * 0.06), y, z * (1 + n * 0.06));
    const k = 0.75 + 0.5 * n;
    col.set([0.13 * k, 0.04 * k, 0.034 * k], i * 3);
  }
  skin.setAttribute("color", new BufferAttribute(col, 3));
  skin.computeVertexNormals();
  const flesh = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.4,
  });
  group.add(new Mesh(skin, flesh));
  const ball = new SphereGeometry(1, 18, 12);
  const eyes = new MeshBasicMaterial({ color: 0xc89a3a });
  const black = new MeshBasicMaterial({ color: 0x020202 });
  for (const s of [1, -1]) {
    const eye = new Mesh(ball, eyes);
    eye.position.set(3.0, -2.4, s * 2.6);
    eye.scale.set(0.95, 1.05, 0.95);
    group.add(eye);
    // A squid's slot of a pupil, looking out and up.
    const slot = new Mesh(ball, black);
    slot.position.set(3.45, -2.2, s * 3.12);
    slot.scale.set(0.62, 0.34, 0.62);
    group.add(slot);
  }
  return {
    group,
    eyes,
    dispose: () => {
      skin.dispose();
      ball.dispose();
      flesh.dispose();
      eyes.dispose();
      black.dispose();
    },
  };
}
