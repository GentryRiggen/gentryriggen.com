/** Little bursts of light: a catch, a rescue, a goodbye. */
import * as THREE from "three";
import { paint } from "./kit";

const COUNT = 160;

export interface Sparkles {
  points: THREE.Points;
  burst: (at: THREE.Vector3, count: number, spread: number) => void;
  update: (dt: number) => void;
}

export function createSparkles(
  colors = ["#ffe27a", "#ffffff", "#ffb3cf", "#b8f08a"]
): Sparkles {
  const position = new Float32Array(COUNT * 3).fill(-999);
  const color = new Float32Array(COUNT * 3);
  const speed = new Float32Array(COUNT * 3);
  const life = new Float32Array(COUNT);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.24,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      map: paint(64, (g, w, h) => {
        g.translate(w / 2, h / 2);
        const c = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
        c.addColorStop(0, "rgba(255,255,255,1)");
        c.addColorStop(0.25, "rgba(255,255,255,0.5)");
        c.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = c;
        g.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const r = i % 2 ? w * 0.09 : w * 0.5;
          g.lineTo(
            Math.cos((i / 8) * Math.PI * 2) * r,
            Math.sin((i / 8) * Math.PI * 2) * r
          );
        }
        g.fill();
        g.beginPath();
        g.arc(0, 0, w * 0.16, 0, 7);
        g.fill();
      }),
    })
  );
  points.frustumCulled = false;
  points.renderOrder = 10;
  let next = 0;
  const c = new THREE.Color();
  return {
    points,
    burst(at, count, spread) {
      for (let i = 0; i < count; i += 1) {
        const k = next % COUNT;
        next += 1;
        const a = Math.random() * Math.PI * 2;
        const up = 0.4 + Math.random();
        position.set([at.x, at.y, at.z], k * 3);
        speed.set(
          [
            Math.cos(a) * spread * Math.random(),
            up * spread,
            Math.sin(a) * spread * Math.random(),
          ],
          k * 3
        );
        c.set(colors[k % colors.length]);
        color.set([c.r, c.g, c.b], k * 3);
        life[k] = 0.7 + Math.random() * 0.7;
      }
      geometry.attributes.color.needsUpdate = true;
    },
    update(dt) {
      for (let k = 0; k < COUNT; k += 1) {
        if (life[k] <= 0) continue;
        life[k] -= dt;
        if (life[k] <= 0) {
          position[k * 3 + 1] = -999;
          continue;
        }
        speed[k * 3 + 1] -= dt * 1.7;
        for (let j = 0; j < 3; j += 1)
          position[k * 3 + j] += speed[k * 3 + j] * dt;
      }
      geometry.attributes.position.needsUpdate = true;
    },
  };
}
