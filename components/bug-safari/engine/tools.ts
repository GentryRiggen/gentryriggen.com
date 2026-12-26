/** The kind tools: a soft net, a clear jar, a drop of sugar water, a leaf. */
import * as THREE from "three";
import { ball, limb, matte } from "./kit";
import { broadLeaf } from "./habitats";

export type ToolId = "net" | "jar" | "drop" | "leaf" | "stick";

function net(): THREE.Group {
  const group = new THREE.Group();
  const wood = matte("#c98b4a", { roughness: 0.6 });
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.85, 0.045, 10, 48),
    matte("#f2f2ee", { roughness: 0.4 })
  );
  rim.rotation.x = Math.PI / 2;
  const cloth = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  cloth.scale.y = 1.35;
  const mesh = new THREE.Mesh(
    cloth.geometry,
    new THREE.MeshBasicMaterial({
      color: "#ffffff",
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    })
  );
  mesh.scale.y = 1.35;
  group.add(
    rim,
    cloth,
    mesh,
    limb(
      [
        [0.85, 0, 0],
        [1.5, 0.3, 0.5],
        [3.4, 1.3, 2.1],
      ],
      [0.05, 0.06, 0.07],
      wood
    )
  );
  return group;
}

function jar(): THREE.Group {
  const group = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: "#e9fbff",
    transparent: true,
    opacity: 0.24,
    roughness: 0.03,
    clearcoat: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const profile = [
    [0.86, 0],
    [0.86, 1.05],
    [0.8, 1.22],
    [0.6, 1.3],
    [0, 1.32],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), glass);
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.035, 8, 48),
    new THREE.MeshPhysicalMaterial({
      color: "#d8f4fb",
      roughness: 0.05,
      clearcoat: 1,
      transparent: true,
      opacity: 0.75,
    })
  );
  lip.rotation.x = Math.PI / 2;
  group.add(body, lip);
  return group;
}

function drop(): THREE.Group {
  const group = new THREE.Group();
  const water = new THREE.MeshPhysicalMaterial({
    color: "#ffd98a",
    roughness: 0.02,
    clearcoat: 1,
    transparent: true,
    opacity: 0.85,
  });
  group.add(
    ball([0.13, 0.15, 0.13], [0, 0, 0], water),
    ball(
      [0.3, 0.06, 0.2],
      [0, 0.1, 0.05],
      matte("#dfe5ea", { metalness: 0.8, roughness: 0.25 })
    ),
    limb(
      [
        [0, 0.12, 0.2],
        [0.3, 0.4, 1.1],
        [0.9, 0.9, 2.4],
      ],
      [0.035, 0.035, 0.05],
      matte("#dfe5ea", { metalness: 0.8, roughness: 0.25 })
    )
  );
  return group;
}

function leaf(): THREE.Group {
  const group = new THREE.Group();
  const blade = broadLeaf(1.9, 1.2, "#8cc84a", "#4f9a34");
  blade.scale.y = 0.6;
  group.add(blade);
  return group;
}

function stick(): THREE.Group {
  const group = new THREE.Group();
  group.add(
    limb(
      [
        [0, 0, 0],
        [0.5, 0.25, 0.5],
        [1.7, 0.9, 1.9],
      ],
      [0.03, 0.045, 0.06],
      matte("#8d6e45")
    ),
    ball([0.12, 0.015, 0.07], [0.42, 0.34, 0.36], matte("#7fb03c"), true)
  );
  return group;
}

const MAKE: Record<ToolId, () => THREE.Group> = { net, jar, drop, leaf, stick };

export function createTool(id: ToolId): THREE.Group {
  const group = MAKE[id]();
  group.traverse((node) => {
    node.castShadow = id !== "jar" && id !== "net";
    node.renderOrder = 5;
  });
  return group;
}
