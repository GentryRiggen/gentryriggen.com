/** A small round tree frog who turns up where nobody asked for one. */
import * as THREE from "three";
import { ball, both, eyes, matte, shell } from "../kit";

export interface Frog {
  root: THREE.Group;
  /** `blink` closes the eyes, `puff` blows the throat up for a croak. */
  face: (blink: number, puff: number) => void;
}

export function frog(): Frog {
  const root = new THREE.Group();
  const green = shell("#6cc644", { roughness: 0.4, clearcoat: 0.6 });
  const pale = shell("#f4f0c8", { roughness: 0.45, clearcoat: 0.4 });
  const orange = matte("#ff8c3a", { roughness: 0.5 });
  const gold = shell("#ffb52e", { roughness: 0.2 });
  const smile = matte("#3c7a2a");
  const throat = ball([0.27, 0.17, 0.2], [0, 0.2, 0.2], pale);
  const lids: THREE.Mesh[] = [];
  root.add(
    ball([0.42, 0.3, 0.42], [0, 0.32, -0.08], green),
    ball([0.36, 0.17, 0.3], [0, 0.38, 0.14], green),
    throat,
    both((s) => {
      const side = new THREE.Group();
      const lid = ball(0.128, [0.23 * s, 0.56, 0.12], green, true);
      lids.push(lid);
      side.add(
        ball(0.13, [0.23 * s, 0.55, 0.1], green),
        ball(0.105, [0.235 * s, 0.56, 0.17], gold, true),
        lid,
        ball([0.09, 0.05, 0.07], [0.27 * s, 0.05, 0.38], orange, true),
        ball([0.1, 0.12, 0.12], [0.31 * s, 0.14, 0.24], green, true),
        ball([0.17, 0.13, 0.26], [0.4 * s, 0.13, -0.06], green, true)
      );
      return side;
    }),
    eyes([0.045, 0.075, 0.03], [0.245, 0.56, 0.258]),
    ...Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12 - 0.5) * 2;
      return ball(
        0.014,
        [a * 0.24, 0.33 + a * a * 0.05, 0.41 - a * a * 0.09],
        smile,
        true
      );
    })
  );
  return {
    root,
    face(blink, puff) {
      for (const lid of lids) lid.position.z = 0.1 + blink * 0.12;
      throat.scale.set(0.27 + puff * 0.08, 0.17 + puff * 0.1, 0.2 + puff * 0.1);
    },
  };
}
