"use client";

import { useEffect, useMemo, useRef } from "react";
import type {
  DiveRuntime,
  SceneRuntime,
} from "@/components/shipwreck/scene/runtime";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { shipToEarth } from "@/lib/shipwreck/walk/slope";

interface TreasureMapProps {
  runtime: SceneRuntime;
  spec: ShipSpec;
  target: DiveRuntime["targets"][number];
}

/** The parchment's size, and the sea floor kept round what is on it. */
const W = 240;
const H = 200;
const MARGIN = 34;
/** The least it shows across (m), so a near chest is not on top of her. */
const LEAST_M = 34;

/**
 * The dive's treasure map (the Queen Anne's Revenge, 1.91): her wreck from
 * above, an X on our pretend chest, and an arrow that is you. It says
 * "Just pretend", as the chest's own card does. Reads the sub each frame and
 * moves the arrow without rendering again.
 */
export default function TreasureMap({
  runtime,
  spec,
  target,
}: TreasureMapProps) {
  const me = useRef<SVGGElement>(null);
  const map = useMemo(() => {
    const lie = runtime.dive?.lie;
    if (!lie) return null;
    const { pose } = lie.parts[0];
    const half = spec.loa / 2;
    const b = spec.beam / 2;
    const hull: [number, number][] = [
      [-half, b * 0.62],
      [-half * 0.5, b],
      [half * 0.35, b],
      [half * 0.75, b * 0.62],
      [half, 0],
      [half * 0.75, -b * 0.62],
      [half * 0.35, -b],
      [-half * 0.5, -b],
      [-half, -b * 0.62],
    ];
    const at = (x: number, y: number) => {
      const p = shipToEarth(pose, [x, y, 2]);
      return [p[0], p[1]] as const;
    };
    const ship = hull.map(([x, y]) => at(x, y));
    const [tx, ty] = target.pos;
    const xs = [...ship.map((p) => p[0]), tx];
    const ys = [...ship.map((p) => p[1]), ty];
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const my = (Math.min(...ys) + Math.max(...ys)) / 2;
    const across = Math.max(
      LEAST_M,
      Math.max(...xs) - Math.min(...xs),
      ((Math.max(...ys) - Math.min(...ys)) * W) / H
    );
    const k = (W - MARGIN * 2) / across;
    // From above: x to the right, port (+y) up.
    const px = (x: number) => W / 2 + (x - mx) * k;
    const py = (y: number) => H / 2 - (y - my) * k;
    const masts = [spec.lbp * 0.3, -1, -spec.lbp * 0.33].map((x) => at(x, 0));
    return {
      px,
      py,
      hull: `M${ship.map((p) => `${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join("L")}Z`,
      masts: masts.map((p) => [px(p[0]), py(p[1])] as const),
      cross: [px(tx), py(ty)] as const,
    };
  }, [runtime, spec, target]);

  useEffect(() => {
    if (!map) return;
    let raf = 0;
    const loop = () => {
      const sub = runtime.dive?.sub;
      if (sub && me.current) {
        // Off the map: held at its edge.
        const x = Math.max(12, Math.min(W - 12, map.px(sub.x)));
        const y = Math.max(12, Math.min(H - 12, map.py(sub.y)));
        me.current.setAttribute(
          "transform",
          `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((-sub.yaw * 180) / Math.PI).toFixed(1)})`
        );
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [map, runtime]);

  if (!map) return null;
  const [cx, cy] = map.cross;
  return (
    <div className="pointer-events-none absolute bottom-[calc(max(1rem,env(safe-area-inset-bottom))+15.5rem)] right-[max(1rem,env(safe-area-inset-right))] w-60 -rotate-2 rounded-lg border-4 border-amber-900/70 bg-amber-200 p-1 text-amber-950 shadow-xl shadow-black/50 landscape:bottom-[max(1rem,env(safe-area-inset-bottom))] landscape:right-[calc(max(1rem,env(safe-area-inset-right))+10rem)] dark:bg-amber-200">
      <p
        data-testid="shipwreck-treasure-map"
        className="text-center text-sm font-bold leading-tight"
      >
        Our treasure map
        <span className="block font-semibold">
          Just pretend! X marks the spot
        </span>
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="A map of her wreck: an X on the pretend chest, and an arrow where you are"
        className="block w-full short:h-36"
      >
        <path
          d="M10 30q14-7 28 0t28 0M176 18q12-6 24 0t24 0M14 176q14-7 28 0t28 0"
          className="fill-none stroke-amber-900/40"
          strokeWidth="2"
        />
        <path
          d={map.hull}
          className="fill-amber-700/40 stroke-amber-950"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {map.masts.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3" className="fill-amber-950" />
        ))}
        <path
          d={`M${cx - 9} ${cy - 9}l18 18M${cx + 9} ${cy - 9}l-18 18`}
          className="fill-none stroke-red-700"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g ref={me}>
          <path
            d="M11 0L-8 8L-4 0L-8-8Z"
            className="fill-sky-700 stroke-white"
            strokeWidth="1.5"
          />
        </g>
      </svg>
    </div>
  );
}
