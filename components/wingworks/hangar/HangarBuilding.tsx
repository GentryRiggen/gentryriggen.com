"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  type Group,
} from "three";
import { PALETTE } from "../look/palette";
import PartMesh from "../look/PartMesh";
import { shadeRoom } from "./shade";

/** The hangar's inside, metres: x across, z deep, doors on the -z wall. */
export const HANGAR = {
  halfW: 20,
  halfD: 16,
  wall: 8,
  rise: 5,
  doorHalf: 15,
  /** The open doorway's top: above the eaves, so the low sun reaches in. */
  doorTop: 9.5,
} as const;

/**
 * The inside's own colours: warm and a little dark, so the sun coming in
 * through the doors is the bright thing in the room (the outside of the
 * shed, seen in flight, keeps the palette's white).
 */
const INSIDE = {
  wall: "#bcb2a4",
  wallLow: "#8f877d",
  rib: "#8c8174",
  roof: "#a59d92",
  floor: "#b0aaa0",
  /** The sky through the high windows. */
  window: "#cfe0e8",
} as const;

const R = (HANGAR.halfW ** 2 + HANGAR.rise ** 2) / (2 * HANGAR.rise);
const CY = HANGAR.wall + HANGAR.rise - R;
const THETA = Math.asin(HANGAR.halfW / R);

/** Roof height at x. */
const roofAt = (x: number) => CY + Math.sqrt(R * R - x * x);

function roofGeometry(): BufferGeometry {
  const seg = 40;
  const pos: number[] = [];
  const nrm: number[] = [];
  for (let i = 0; i < seg; i++) {
    const t0 = -THETA + (2 * THETA * i) / seg;
    const t1 = -THETA + (2 * THETA * (i + 1)) / seg;
    const p = (t: number, z: number) => [
      R * Math.sin(t),
      CY + R * Math.cos(t),
      z,
    ];
    const n = (t: number) => [-Math.sin(t), -Math.cos(t), 0];
    const a = p(t0, -HANGAR.halfD);
    const b = p(t1, -HANGAR.halfD);
    const c = p(t0, HANGAR.halfD);
    const d = p(t1, HANGAR.halfD);
    for (const [v, t] of [
      [a, t0],
      [c, t0],
      [b, t1],
      [b, t1],
      [c, t0],
      [d, t1],
    ] as const) {
      pos.push(...v);
      nrm.push(...n(t));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nrm, 3));
  return g;
}

/**
 * The arched end wall above the eaves; with `door`, the doorway's top is
 * cut out of it.
 */
function gableGeometry(door = false): ShapeGeometry {
  const s = new Shape();
  s.moveTo(-HANGAR.halfW, HANGAR.wall);
  for (let i = 0; i <= 32; i++) {
    const x = -HANGAR.halfW + (2 * HANGAR.halfW * i) / 32;
    s.lineTo(x, roofAt(x));
  }
  s.lineTo(HANGAR.halfW, HANGAR.wall);
  if (door) {
    s.lineTo(HANGAR.doorHalf, HANGAR.wall);
    s.lineTo(HANGAR.doorHalf, HANGAR.doorTop);
    s.lineTo(-HANGAR.doorHalf, HANGAR.doorTop);
    s.lineTo(-HANGAR.doorHalf, HANGAR.wall);
  }
  return new ShapeGeometry(s, 4);
}

/** Polished concrete: big slabs with soft seams and a little mottling. */
function floorTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = PALETTE.floor;
  g.fillRect(0, 0, size, size);
  // Soft mottling, deterministic.
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 900; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = 6 + rnd() * 26;
    const light = rnd() > 0.5;
    g.fillStyle = light ? "rgba(255,255,255,0.05)" : "rgba(90,85,75,0.035)";
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  // Slab seams every half tile (the texture covers 8 m: seams every 4 m).
  g.strokeStyle = "rgba(80,78,72,0.28)";
  g.lineWidth = 2;
  for (const p of [1, size / 2]) {
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p, size);
    g.moveTo(0, p);
    g.lineTo(size, p);
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set((HANGAR.halfW * 2) / 8, (HANGAR.halfD * 2) / 8);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The painted sign on the back wall. */
function signTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = PALETTE.blue;
  // A rounded panel (CanvasRenderingContext2D.roundRect is Safari 16+).
  const [x, y, w, h, r] = [8, 8, 1008, 240, 36];
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  g.fill();
  g.fillStyle = "#ffffff";
  g.font = "700 128px Inter, 'Helvetica Neue', Arial, sans-serif";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillText("WINGWORKS", 560, 136);
  // A small plane mark.
  g.save();
  g.translate(118, 128);
  g.scale(4.2, 4.2);
  g.translate(-12, -12);
  g.fill(
    new Path2D(
      "M21.4 12c0-.85-.7-1.45-1.6-1.45h-4.6L10.4 3H8.3l2.4 7.55H6.2L4.6 8.3H3l.9 3.7-.9 3.7h1.6l1.6-2.25h4.5L8.3 21h2.1l4.8-7.55h4.6c.9 0 1.6-.6 1.6-1.45z"
    )
  );
  g.restore();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Wall({
  x0,
  x1,
  z,
  y0 = 0,
  y1 = HANGAR.wall,
  facing,
}: {
  x0: number;
  x1: number;
  z: number;
  y0?: number;
  y1?: number;
  facing: 1 | -1;
}) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  return (
    <group position={[cx, 0, z]} rotation={[0, facing > 0 ? 0 : Math.PI, 0]}>
      <mesh position={[0, (y0 + y1) / 2, 0]} castShadow receiveShadow>
        <planeGeometry args={[w, y1 - y0]} />
        <meshStandardMaterial color={INSIDE.wall} roughness={0.85} />
      </mesh>
      {y0 === 0 && (
        <>
          <mesh position={[0, 0.65, 0.02]} receiveShadow>
            <planeGeometry args={[w, 1.3]} />
            <meshStandardMaterial color={INSIDE.wallLow} roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.38, 0.03]}>
            <planeGeometry args={[w, 0.16]} />
            <meshStandardMaterial color={PALETTE.trim} roughness={0.6} />
          </mesh>
        </>
      )}
      {/* Wall ribs every 2 m. */}
      {Array.from({ length: Math.floor(w / 2) - 1 }, (_, i) => (
        <mesh
          key={i}
          position={[-w / 2 + 2 + i * 2, (y0 + y1) / 2 + 0.4, 0.04]}
        >
          <boxGeometry args={[0.08, y1 - y0 - 0.8, 0.06]} />
          <meshStandardMaterial color={INSIDE.rib} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function SideWall({ side }: { side: 1 | -1 }) {
  const x = side * HANGAR.halfW;
  const depth = HANGAR.halfD * 2;
  return (
    <group
      position={[x, 0, 0]}
      rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
    >
      <mesh position={[0, HANGAR.wall / 2, 0]} castShadow receiveShadow>
        <planeGeometry args={[depth, HANGAR.wall]} />
        <meshStandardMaterial color={INSIDE.wall} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.65, 0.02]} receiveShadow>
        <planeGeometry args={[depth, 1.3]} />
        <meshStandardMaterial color={INSIDE.wallLow} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.38, 0.03]}>
        <planeGeometry args={[depth, 0.16]} />
        <meshStandardMaterial color={PALETTE.trim} roughness={0.6} />
      </mesh>
      {/* High windows: a bright band of daylight. */}
      {[-10.5, -3.5, 3.5, 10.5].map((z) => (
        <group key={z} position={[z, 6.3, 0.03]}>
          <mesh>
            <planeGeometry args={[5.6, 1.5]} />
            <meshBasicMaterial color={INSIDE.window} toneMapped={false} />
          </mesh>
          {[-1.4, 0, 1.4].map((m) => (
            <mesh key={m} position={[m, 0, 0.02]}>
              <boxGeometry args={[0.08, 1.5, 0.04]} />
              <meshStandardMaterial color={PALETTE.steel} />
            </mesh>
          ))}
          <mesh position={[0, -0.8, 0.04]}>
            <boxGeometry args={[5.8, 0.12, 0.12]} />
            <meshStandardMaterial color={PALETTE.steel} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Trusses() {
  const zs = [-15.8, -12, -8, -4, 0, 4, 8, 12, 15.8];
  return (
    <>
      {zs.map((z) => (
        <group key={z}>
          <mesh position={[0, CY, z]} rotation={[0, 0, Math.PI / 2 - THETA]}>
            <torusGeometry args={[R - 0.25, 0.16, 4, 48, THETA * 2]} />
            <meshStandardMaterial
              color={PALETTE.steel}
              roughness={0.5}
              metalness={0.4}
            />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[s * (HANGAR.halfW - 0.2), HANGAR.wall / 2, z]}
            >
              <boxGeometry args={[0.36, HANGAR.wall, 0.36]} />
              <meshStandardMaterial
                color={PALETTE.steel}
                roughness={0.5}
                metalness={0.4}
              />
            </mesh>
          ))}
        </group>
      ))}
      {/* Purlins along the roof. */}
      {[-0.32, -0.16, 0, 0.16, 0.32].map((t) => (
        <mesh
          key={t}
          position={[R * Math.sin(t) * 0.995, CY + (R - 0.4) * Math.cos(t), 0]}
          rotation={[0, 0, -t]}
        >
          <boxGeometry args={[0.14, 0.24, HANGAR.halfD * 2]} />
          <meshStandardMaterial
            color={PALETTE.steel}
            roughness={0.5}
            metalness={0.4}
          />
        </mesh>
      ))}
    </>
  );
}

function Lamps() {
  return (
    <>
      {[-8, 0, 8].flatMap((x) =>
        [-9, -1, 7].map((z) => (
          <group key={`${x},${z}`} position={[x, roofAt(x) - 1.6, z]}>
            <mesh>
              <boxGeometry args={[0.5, 0.16, 3]} />
              <meshStandardMaterial color={PALETTE.steel} roughness={0.5} />
            </mesh>
            <mesh position={[0, -0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.36, 2.8]} />
              <meshBasicMaterial color="#fffaf0" toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.8, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 1.6, 4]} />
              <meshStandardMaterial color={PALETTE.steel} />
            </mesh>
          </group>
        ))
      )}
    </>
  );
}

/** A sliding door panel, pushed open to the side. */
function DoorStack({ side }: { side: 1 | -1 }) {
  const w = HANGAR.halfW - HANGAR.doorHalf + 1;
  return (
    <group
      position={[
        side * (HANGAR.doorHalf + w / 2 - 0.5),
        0,
        -HANGAR.halfD - 0.35,
      ]}
    >
      {[0, 1].map((k) => (
        <group key={k} position={[0, 0, -k * 0.35]}>
          <mesh position={[0, HANGAR.doorTop / 2, 0]} receiveShadow>
            <boxGeometry args={[w, HANGAR.doorTop, 0.2]} />
            <meshStandardMaterial color="#dfe3e8" roughness={0.7} />
          </mesh>
          {[1.2, 2.6, 4, 5.4, 6.8, 8.2].map((y) => (
            <mesh key={y} position={[0, y, 0.11]}>
              <boxGeometry args={[w - 0.2, 0.08, 0.04]} />
              <meshStandardMaterial color="#c4cad2" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Props() {
  return (
    <group>
      {/* Workbench and pegboard, back left. */}
      <group position={[-12, 0, HANGAR.halfD - 0.6]}>
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[5, 0.08, 0.9]} />
          <meshStandardMaterial color="#c8a57a" roughness={0.7} />
        </mesh>
        {[-2.3, 2.3].map((x) => (
          <mesh key={x} position={[x, 0.46, 0]}>
            <boxGeometry args={[0.08, 0.92, 0.8]} />
            <meshStandardMaterial color={PALETTE.steel} />
          </mesh>
        ))}
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[4.6, 0.04, 0.8]} />
          <meshStandardMaterial color={PALETTE.steel} />
        </mesh>
        <mesh position={[0, 2.2, 0.38]}>
          <boxGeometry args={[4.6, 1.8, 0.04]} />
          <meshStandardMaterial color="#3a414b" roughness={0.8} />
        </mesh>
        {[-1.6, -0.9, -0.2, 0.6, 1.3, 1.9].map((x, i) => (
          <mesh key={x} position={[x, 2.1 + (i % 2) * 0.35, 0.33]}>
            <boxGeometry args={[0.08, 0.55 - (i % 3) * 0.1, 0.05]} />
            <meshStandardMaterial color={i % 2 ? PALETTE.orange : "#c4cad2"} />
          </mesh>
        ))}
      </group>
      {/* Orange roll cabinet. */}
      <group position={[-7.6, 0, HANGAR.halfD - 0.8]} rotation={[0, -0.15, 0]}>
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 1.1, 0.7]} />
          <meshStandardMaterial color={PALETTE.orange} roughness={0.45} />
        </mesh>
        {[0.25, 0.5, 0.75, 1.0].map((y) => (
          <mesh key={y} position={[0, y + 0.05, -0.36]}>
            <boxGeometry args={[1.2, 0.03, 0.02]} />
            <meshStandardMaterial color={PALETTE.charcoal} />
          </mesh>
        ))}
        <mesh position={[0, 1.2, 0]}>
          <boxGeometry args={[1.42, 0.06, 0.72]} />
          <meshStandardMaterial color={PALETTE.charcoal} />
        </mesh>
      </group>
      {/* Blue drums, back right. */}
      {[
        [14.6, 13.6],
        [15.6, 14.4],
        [16.4, 13.3],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.55, z]} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.36, 1.1, 18]} />
          <meshStandardMaterial color={PALETTE.blue} roughness={0.45} />
        </mesh>
      ))}
      {/* Crates, right wall. */}
      {[
        [17.8, 0.5, 6, 1, 0.1],
        [17.9, 0.5, 4.7, 1, -0.05],
        [17.85, 1.5, 5.4, 1, 0.2],
        [16.6, 0.4, 5.3, 0.8, 0.3],
      ].map(([x, y, z, s, r], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          rotation={[0, r, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[s, s, s]} />
          <meshStandardMaterial
            color={i % 2 ? "#d2b48a" : "#c9a97c"}
            roughness={0.8}
          />
        </mesh>
      ))}
      {/* Tyre stack. */}
      {[0, 1, 2].map((k) => (
        <mesh
          key={k}
          position={[15.5, 0.16 + k * 0.3, -9]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.42, 0.16, 10, 24]} />
          <meshStandardMaterial color={PALETTE.tyre} roughness={0.9} />
        </mesh>
      ))}
      {/* A spare wing and propeller on a rack, left wall. */}
      <group position={[-HANGAR.halfW + 1.1, 0, -4]}>
        {[1.6, 3.0].map((y) => (
          <mesh key={y} position={[0.1, y, 0]}>
            <boxGeometry args={[0.6, 0.06, 5]} />
            <meshStandardMaterial color={PALETTE.steel} />
          </mesh>
        ))}
        {[-2.3, 2.3].map((z) => (
          <mesh key={z} position={[0.1, 1.7, z]}>
            <boxGeometry args={[0.08, 3.4, 0.08]} />
            <meshStandardMaterial color={PALETTE.steel} />
          </mesh>
        ))}
        <group
          position={[0.1, 1.72, 0]}
          rotation={[0, Math.PI, 0]}
          userData={{ ownPaint: true }}
        >
          <PartMesh part="wing-small" />
        </group>
        <group
          position={[0.1, 3.8, 0.8]}
          rotation={[0, 0, Math.PI / 2]}
          userData={{ ownPaint: true }}
        >
          <PartMesh part="propeller" />
        </group>
      </group>
    </group>
  );
}

/**
 * The hangar: polished concrete, ribbed walls with a blue trim line, an
 * arched roof on steel trusses with hanging lamps, and wide doors open onto
 * the airfield (the -z side). The low sun comes in through them: the walls,
 * roof and gables cast shadows, so it lays a long warm patch across the
 * floor and the rest of the room is in warm shade.
 */
export default function HangarBuilding() {
  const roof = useMemo(() => roofGeometry(), []);
  const gable = useMemo(() => gableGeometry(), []);
  const doorGable = useMemo(() => gableGeometry(true), []);
  const room = useRef<Group>(null);
  useLayoutEffect(() => {
    if (room.current) shadeRoom(room.current);
  }, []);
  const floor = useMemo(() => floorTexture(), []);
  const sign = useMemo(() => signTexture(), []);
  const d = HANGAR.halfD;
  return (
    <group ref={room}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 0]}
        receiveShadow
      >
        <planeGeometry args={[HANGAR.halfW * 2, d * 2]} />
        <meshStandardMaterial
          map={floor}
          color={INSIDE.floor}
          roughness={0.8}
          metalness={0.02}
        />
      </mesh>
      <mesh geometry={roof} castShadow receiveShadow>
        <meshStandardMaterial
          color={INSIDE.roof}
          roughness={0.9}
          side={DoubleSide}
        />
      </mesh>
      <Wall x0={-HANGAR.halfW} x1={HANGAR.halfW} z={d} facing={-1} />
      <mesh
        geometry={gable}
        position={[0, 0, d]}
        rotation={[0, Math.PI, 0]}
        castShadow
      >
        <meshStandardMaterial
          color={INSIDE.wall}
          roughness={0.85}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, 6.2, d - 0.06]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[9, 2.25]} />
        <meshStandardMaterial map={sign} transparent roughness={0.6} />
      </mesh>
      <SideWall side={1} />
      <SideWall side={-1} />
      {/* Front: the door posts, the header and the gable above. */}
      <Wall x0={-HANGAR.halfW} x1={-HANGAR.doorHalf} z={-d} facing={1} />
      <Wall x0={HANGAR.doorHalf} x1={HANGAR.halfW} z={-d} facing={1} />
      <mesh position={[0, HANGAR.doorTop + 0.3, -d]} castShadow>
        <boxGeometry args={[HANGAR.doorHalf * 2 + 0.6, 0.6, 0.5]} />
        <meshStandardMaterial
          color={PALETTE.steel}
          roughness={0.5}
          metalness={0.3}
        />
      </mesh>
      <mesh geometry={doorGable} position={[0, 0, -d]} castShadow>
        <meshStandardMaterial
          color={INSIDE.wall}
          roughness={0.85}
          side={DoubleSide}
        />
      </mesh>
      <DoorStack side={1} />
      <DoorStack side={-1} />
      <Trusses />
      <Lamps />
      <Props />
    </group>
  );
}
