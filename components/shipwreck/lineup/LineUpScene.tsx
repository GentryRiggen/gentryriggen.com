"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  type OrthographicCamera,
  PMREMGenerator,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  createTitanicModel,
  type TitanicModel,
} from "@/components/shipwreck/model/shipModel";
import { LANDMARKS } from "@/lib/shipwreck/lineup/landmarks";
import { getShip } from "@/lib/shipwreck/ships";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import {
  layoutLineup,
  type LineupMode,
  type Placed,
} from "@/lib/shipwreck/lineup/layout";
import { ELEVATION_RAD, type View } from "@/lib/shipwreck/lineup/view";
import { buildLandmark, disposeLandmark } from "./landmarkMeshes";
import { bigNameOf, type ShipStyle } from "@/lib/shipwreck/style";

/** What the scene reports for the e2e budget and the loading words. */
export interface LineUpRenderInfo {
  built: number;
  total: number;
  calls: number;
  triangles: number;
  /** Some ship is still standing up or lying down. */
  turning: boolean;
  /** The paint each built ship wears (null: one paint). */
  liveries: Record<string, string | null>;
}

interface LineUpSceneProps {
  mode: LineupMode;
  /** Each ship's paint (resolved: one of hers, or null). A change repaints
   *  her in place (a copy of colours, never a rebuild). */
  liveries: Record<ShipId, string | null>;
  /** Each ship's own style (1.45, "Make her yours"), put on as she is built. */
  styles?: Partial<Record<ShipId, ShipStyle>>;
  view: View;
  dark: boolean;
  reducedMotion: boolean;
  /** Each ship built (one a frame, so they join the row one by one). */
  onProgress?: (built: number, total: number) => void;
  /** The ships started or stopped standing up or lying down. */
  onTurning?: (turning: boolean) => void;
  /** The renderer's last frame, read when asked (dev and e2e). */
  infoRef?: { current: (() => LineUpRenderInfo) | null };
}

const SKY = { light: 0xbcd6ea, dark: 0x0b1530 };
/** How long a ship takes to stand up or lie down, s, and the stagger. */
const TURN_S = 1.1;
const STAGGER_S = 0.09;
/** Land and sea run this far past the row and this deep (out of view). */
const FAR_M = 4000;
const DEEP_M = 600;

export default function LineUpScene(props: LineUpSceneProps) {
  return (
    <Canvas
      orthographic
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ near: 1, far: 8000, zoom: 1, position: [0, 0, 3000] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      className="touch-none"
      data-testid="shipwreck-lineup-canvas"
    >
      <Stage {...props} />
    </Canvas>
  );
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

interface ShipSlot {
  id: string;
  ship: ShipId;
  outer: Group;
  model: TitanicModel;
  lie: Placed;
  stand: Placed;
  /** 0 lying, 1 standing. */
  t: number;
  /** Seconds left before she starts to turn (the stagger). */
  wait: number;
}

function Stage({
  mode,
  liveries,
  styles,
  view,
  dark,
  reducedMotion,
  onProgress,
  onTurning,
  infoRef,
}: LineUpSceneProps) {
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  const width = useThree((s) => s.size.width);
  const lie = useMemo(() => layoutLineup("lie"), []);
  const stand = useMemo(() => layoutLineup("stand"), []);
  const shipsLie = useMemo(
    () => lie.filter((p) => p.item.kind === "ship"),
    [lie]
  );
  const ships = useRef<ShipSlot[]>([]);
  const turning = useRef(false);
  const built = useRef(0);
  const row = useMemo(() => new Group(), []);
  const modeRef = useRef(mode);
  // Read when each ship is built: a new paint must never rebuild them.
  const liveriesRef = useRef(liveries);
  const stylesRef = useRef(styles);
  const darkRef = useRef(dark);
  // Read through a ref: a new callback must never rebuild the ships.
  const progressRef = useRef(onProgress);
  const turningRef = useRef(onTurning);
  useEffect(() => {
    progressRef.current = onProgress;
    turningRef.current = onTurning;
  });

  // The sky and a reflection map made in code (nothing downloaded).
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    scene.environment = env;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [get]);
  useEffect(() => {
    const { scene } = get();
    scene.background = new Color(dark ? SKY.dark : SKY.light);
    scene.environmentIntensity = dark ? 0.15 : 0.7;
    darkRef.current = dark;
    // Lit windows at dusk.
    for (const s of ships.current) s.model.handles.setPower(dark ? 1 : 0);
    invalidate();
  }, [get, dark, invalidate]);

  // The land, the sea and the landmarks: built once.
  useEffect(() => {
    const land = new Mesh(
      new BoxGeometry(FAR_M, DEEP_M, 400),
      new MeshStandardMaterial({ color: 0x7d8a6a, roughness: 1 })
    );
    land.position.set(-FAR_M / 2, -DEEP_M / 2, -140);
    land.name = "lineup-land";
    const sea = new Mesh(
      new BoxGeometry(FAR_M * 2, DEEP_M, 400),
      new MeshStandardMaterial({
        color: 0x2a6f9a,
        roughness: 0.3,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    // See-through, so the hull below the waterline still shows.
    sea.position.set(FAR_M, -DEEP_M / 2, -140);
    sea.renderOrder = 2;
    sea.name = "lineup-sea";
    row.add(land, sea);
    const marks = LANDMARKS.map((l) => {
      const mesh = buildLandmark(l.id);
      const p = lie.find((q) => q.item.id === l.id)!;
      mesh.position.set(p.x, p.y, 0);
      row.add(mesh);
      return mesh;
    });
    invalidate();
    return () => {
      row.remove(land, sea, ...marks);
      for (const m of [land, sea]) {
        m.geometry.dispose();
        (m.material as MeshStandardMaterial).dispose();
      }
      for (const m of marks) disposeLandmark(m);
    };
  }, [row, lie, invalidate]);

  // The ships, one a frame, longest first.
  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    const total = shipsLie.length;
    const next = () => {
      if (cancelled) return;
      const i = ships.current.length;
      if (i >= total) return;
      const p = shipsLie[i];
      const spec = getShip(p.item.shipId!);
      const standAt = stand.find((q) => q.item.id === p.item.id)!;
      // The low tier: 9 to 20 draw calls a ship (measured on `?model`).
      // In her paint (a fun one is made only now, the first time it shows).
      const model = createTitanicModel(spec, {
        quality: "low",
        breakX: null,
        livery: liveriesRef.current[spec.id],
        bigName: bigNameOf(stylesRef.current?.[spec.id]),
      });
      model.handles.setStyle(stylesRef.current?.[spec.id] ?? null);
      model.handles.setPower(darkRef.current ? 1 : 0);
      const outer = new Group();
      outer.name = `lineup-ship-${p.item.id}`;
      const inner = new Group();
      // Her stern at the pivot (her frame's origin is midships).
      inner.position.x = -spec.stations[0].x;
      inner.add(model.handles.root);
      outer.add(inner);
      const standing = modeRef.current === "stand";
      const slot: ShipSlot = {
        id: p.item.id,
        ship: spec.id,
        outer,
        model,
        lie: p,
        stand: standAt,
        t: standing ? 1 : 0,
        wait: 0,
      };
      pose(slot);
      row.add(outer);
      ships.current.push(slot);
      built.current = ships.current.length;
      progressRef.current?.(built.current, total);
      invalidate();
      raf = requestAnimationFrame(next);
    };
    raf = requestAnimationFrame(next);
    const list = ships.current;
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      for (const s of list) {
        row.remove(s.outer);
        s.model.dispose();
      }
      list.length = 0;
      built.current = 0;
    };
  }, [row, shipsLie, stand, invalidate]);

  // A paint tapped: repaint her (one frame, only on a change).
  useEffect(() => {
    liveriesRef.current = liveries;
    let changed = false;
    for (const s of ships.current) {
      const want = liveries[s.ship];
      if (!want || s.model.handles.livery === want) continue;
      s.model.handles.setLivery(want);
      changed = true;
    }
    if (changed) invalidate();
  }, [liveries, invalidate]);

  // Stand them up / lie them down: staggered, longest first.
  useEffect(() => {
    modeRef.current = mode;
    const target = mode === "stand" ? 1 : 0;
    ships.current.forEach((s, i) => {
      if (reducedMotion) {
        s.t = target;
        pose(s);
      } else s.wait = i * STAGGER_S;
    });
    turning.current = !reducedMotion && ships.current.length > 0;
    turningRef.current?.(turning.current);
    invalidate();
  }, [mode, reducedMotion, invalidate]);

  useFrame((_, dt) => {
    if (!turning.current) return;
    const target = modeRef.current === "stand" ? 1 : 0;
    turning.current = stepShips(ships.current, target, dt);
    if (turning.current) invalidate();
    else turningRef.current?.(false);
  });

  // The camera: orthographic, `zoom` pixels per metre, 10° above
  // broadside, looking at the view's centre.
  useEffect(() => {
    const cam = get().camera as OrthographicCamera;
    const C = Math.cos(ELEVATION_RAD);
    const S = Math.sin(ELEVATION_RAD);
    const ty = view.cy / C;
    const D = 3000;
    cam.position.set(view.cx, ty + D * S, D * C);
    cam.lookAt(view.cx, ty, 0);
    cam.zoom = width / (2 * view.halfW);
    cam.updateProjectionMatrix();
    invalidate();
  }, [get, view, width, invalidate]);

  useEffect(() => {
    if (!infoRef) return;
    infoRef.current = () => {
      const { gl } = get();
      return {
        built: built.current,
        total: shipsLie.length,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        turning: turning.current,
        liveries: Object.fromEntries(
          ships.current.map((s) => [s.id, s.model.handles.livery])
        ),
      };
    };
    return () => {
      infoRef.current = null;
    };
  }, [infoRef, get, shipsLie]);

  return (
    <>
      <primitive object={row} />
      <hemisphereLight args={[0xffffff, 0x8a8f96, dark ? 0.35 : 1.1]} />
      <directionalLight
        position={[400, 600, 500]}
        intensity={dark ? 0.6 : 2.4}
        color={dark ? 0xaabbdd : 0xffffff}
      />
    </>
  );
}

/** Turn each ship a frame's worth toward `target` (after her stagger);
 *  whether any is still turning. */
function stepShips(list: ShipSlot[], target: number, dt: number): boolean {
  const d = Math.min(dt, 0.05);
  const step = d / TURN_S;
  let moving = false;
  for (const s of list) {
    if (s.t === target) continue;
    moving = true;
    if (s.wait > 0) {
      s.wait -= d;
      continue;
    }
    s.t =
      target > s.t
        ? Math.min(target, s.t + step)
        : Math.max(target, s.t - step);
    pose(s);
  }
  return moving;
}

/** Her pose between lying (t 0) and stood on her stern (t 1). */
function pose(s: ShipSlot): void {
  const e = ease(s.t);
  s.outer.position.set(
    s.lie.x + (s.stand.x - s.lie.x) * e,
    s.lie.y + (s.stand.y - s.lie.y) * e,
    0
  );
  s.outer.rotation.z = s.lie.angle + (s.stand.angle - s.lie.angle) * e;
}
