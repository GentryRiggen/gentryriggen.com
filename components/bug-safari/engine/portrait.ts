/** A bug on its own, posed for its picture (the Bug Book's thumbnails). */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import type { HatId } from "@/lib/bug-safari/hats";
import { createHat, disposeHat } from "./hats";
import { pose, STILL } from "./kit";
import { skyEnvironment } from "./light";
import { buildBug } from "./models";

/** The best side of each bug: turn and tilt, in radians. */
const POSES: Partial<Record<BugId, [number, number]>> = {
  monarch: [0.35, 0.95],
  morpho: [0.35, 0.95],
  lunamoth: [0.25, 1.0],
  dragonfly: [0.6, 0.8],
  mantis: [0.95, 0.25],
  orchidmantis: [0.8, 0.3],
  jumpingspider: [0.35, 0.3],
  giraffeweevil: [1.1, 0.2],
  snail: [1.15, 0.2],
  hermitcrab: [0.75, 0.25],
  fiddlercrab: [0.45, 0.35],
  sandhopper: [1.1, 0.25],
  tigerbeetle: [0.8, 0.55],
  globeskimmer: [0.6, 0.8],
  grasshopper: [1.1, 0.25],
  leafcutter: [0.95, 0.3],
  damselfly: [1.1, 0.35],
  strider: [0.5, 0.6],
  orbweaver: [0.5, 0.6],
  earthworm: [1.0, 0.55],
  gardenant: [0.95, 0.4],
  earwig: [1.05, 0.55],
  centipede: [0.75, 0.65],
  millipede: [0.95, 0.5],
  slug: [-0.95, 0.35],
  housefly: [0.7, 0.55],
  molecricket: [0.75, 0.5],
  inchworm: [1.15, 0.2],
  shieldbug: [0.45, 0.85],
  thornbug: [1.05, 0.2],
  acornweevil: [1.1, 0.3],
  mosquito: [0.95, 0.3],
  scorpion: [0.65, 0.4],
  tarantula: [0.4, 0.4],
  fogbeetle: [0.95, 0.2],
  velvetmite: [0.45, 0.4],
  honeypotant: [0.85, 0.3],
  antlion: [0.55, 0.5],
  dungbeetle: [2.25, 0.35],
  jewelbeetle: [0.65, 0.6],
  whirligig: [0.5, 0.4],
  waterboatman: [0.5, 0.65],
  dragonflynymph: [0.7, 0.5],
  waterscorpion: [0.6, 0.65],
  springtail: [0.75, 0.2],
  rosymaplemoth: [0.35, 0.8],
  elephanthawkmoth: [0.4, 0.8],
  atlasmoth: [0.3, 1.0],
  lacewing: [0.95, 0.4],
  glowworm: [2.2, 0.5],
  headlightbeetle: [0.6, 0.6],
  railroadworm: [0.85, 0.5],
  leafinsect: [0.5, 0.85],
  deadleafbutterfly: [1.25, 0.15],
  peacockspider: [0.6, 0.55],
  wolfspider: [0.5, 0.5],
};

export function createPortraits(size: number) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  scene.environment = skyEnvironment(renderer, {
    top: "#8fc4ee",
    horizon: "#fff1d6",
    ground: "#7a8a4e",
    sun: "#fff2d0",
    sunPower: 26,
  });
  scene.environmentIntensity = 0.75;
  const sun = new THREE.DirectionalLight("#fff0d8", 2.4);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  const shoot = (root: THREE.Object3D, yaw: number, pitch: number) => {
    scene.add(root);
    const box = new THREE.Box3().setFromObject(root);

    const centre = box.getCenter(new THREE.Vector3());
    // Fit what is drawn, not the box's far corners.
    const dir = new THREE.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch)
    );
    const reach = box.getSize(new THREE.Vector3()).length() / 2;
    camera.position.copy(centre).addScaledVector(dir, reach * 4.1);
    camera.lookAt(centre);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL("image/png");
    scene.remove(root);
    return url;
  };
  return {
    take(id: BugId, turn?: number, tilt?: number, isRare = false): string {
      const bug = buildBug(id, isRare);
      pose(bug, 0.55, STILL);
      const [a, b] = POSES[id] ?? [0.7, 0.55];
      const url = shoot(bug.root, turn ?? a, tilt ?? b);
      bug.dispose();
      return url;
    },
    hat(id: HatId): string {
      const hat = createHat(id);
      const url = shoot(hat.node, 0.5, 0.25);
      disposeHat(hat);
      return url;
    },
    dispose() {
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
