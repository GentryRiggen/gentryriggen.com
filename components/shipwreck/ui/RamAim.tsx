"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  AIM_ANGLE_STEP_DEG,
  AIM_ARROW_LEN,
  AIM_HANDLE_R,
  type AimLayout,
  type AimPoint,
  type RamSide,
  aimLayout,
  angleFromHandle,
  arrowPose,
  clientToView,
  fromViewX,
  gashSpan,
  isGlancing,
  ramAimKind,
  roomAtX,
  sideFromViewY,
  sideViewY,
  snapAimAngle,
  stepRoom,
  toViewX,
} from "@/lib/shipwreck/ram/aimGeometry";
import {
  RAM_ANGLE_MAX_DEG,
  RAM_ANGLE_MIN_DEG,
  type RamSea,
  type RamSpeed,
  defaultRamCompartmentId,
  ramRun,
} from "@/lib/shipwreck/ram/ramSpec";
import { getShip } from "@/lib/shipwreck/ships";
import { fullNameOf, shortNameOf } from "@/lib/shipwreck/ships/names";
import type { ShipId, ShipSpec } from "@/lib/shipwreck/ships/types";
import { spotLabel } from "@/lib/shipwreck/whatIf";

/**
 * Ram mode 2.0's aim ("aim it yourself"): the struck ship from above (bow
 * to the right, her left side at the top) and the rammer as a little
 * ship pointing at her side. Drag the little ship (or tap anywhere on the
 * picture) to move where her bow hits: it snaps to the middle of a main
 * room, and dragging across to the other half of the picture changes the
 * side. Turn the big round handle at her stern to set the angle between
 * the two courses (20° to 160°, in 5° steps); the arrow turns about its
 * bow tip. Arrow keys do both (focus the little ship: ← → rooms, ↑ ↓
 * side; focus the handle: ← → turn).
 *
 * On a phone held upright (1.56.1) the picture is narrow, so the handle
 * grows to a finger's width and stands out on its stem: the picture then
 * stands taller, with room above and below her for the handle at its
 * farthest and, beyond that, for the side words, so the handle never
 * covers a word in or under the picture.
 *
 * The hole her bow makes is drawn in red along the side, from the blow's
 * own run (`ramRun`). Working a blow out takes tens of milliseconds (an
 * old iPad: a few hundred), so the hole is only worked out once the aim
 * rests (`AIM_SETTLE_MS` after the last change, never during a drag);
 * until then the last one stays, faded.
 */

/** The smallest a handle is on screen (px): a finger's width (the
 *  foundation's 44 px minimum, with room). */
const AIM_MIN_TOUCH_PX = 48;
/** The smallest the picture's words are on screen (px). */
const AIM_MIN_LABEL_PX = 11;
/** How long the aim rests before its hole is worked out (ms). */
export const AIM_SETTLE_MS = 120;

export interface RamAimValue {
  /** The main room her bow hits (its middle). */
  hitId: string;
  side: RamSide;
  /** Degrees between the two courses (`RAM_ANGLE_MIN_DEG`..`MAX`). */
  angleDeg: number;
}

interface RamAimProps {
  /** The struck ship (her ram-mode spec: `specFor(id, "olympic")`). */
  spec: ShipSpec;
  rammer: ShipId;
  value: RamAimValue;
  /** The rest of the choice, for the hole's preview. */
  stopped: boolean;
  speed: RamSpeed;
  /** The sea (2.0; missing: the Hawke's): her hole is worked out there. */
  sea?: RamSea;
  onAim: (next: RamAimValue) => void;
}

/** The rammer's hull (local frame: tail at 0, bow tip at the arrow's length). */
const HULL_W = 30;
const HULL_PATH = (() => {
  const a = AIM_ARROW_LEN;
  const w = HULL_W / 2;
  return `M0,${-w}L${a * 0.7},${-w}Q${a * 0.94},${-w} ${a},0Q${a * 0.94},${w} ${a * 0.7},${w}L0,${w}Z`;
})();

const WAKES: Record<RamSpeed, number> = { slow: 1, half: 2, full: 3 };

/** The blow's words, big under the picture. */
export function aimWords(angleDeg: number): string {
  const kind = ramAimKind(angleDeg);
  if (kind === "square") return "Straight at her side";
  const how = isGlancing(angleDeg) ? "A scrape" : "A slant";
  return kind === "astern" ? `${how} from behind` : `${how} from ahead`;
}

function sideWord(side: RamSide): string {
  return side === "port" ? "left" : "right";
}

/** The gash as a red band along her side, as deep as the bow went in. */
function gashPath(
  layout: AimLayout,
  span: { fromX: number; toX: number },
  side: RamSide,
  penetrationM: number
): string {
  // At least a finger's breadth along her, so a short stab still shows.
  const minLen = 8 / layout.k;
  const mid = (span.fromX + span.toX) / 2;
  const a = Math.min(span.fromX, mid - minLen / 2);
  const b = Math.max(span.toX, mid + minLen / 2);
  const steps = 10;
  const outer: AimPoint[] = [];
  const inner: AimPoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = a + ((b - a) * i) / steps;
    const hb = layout.halfBreadthAt(x) * layout.k;
    const depth = Math.min(hb, Math.max(4, penetrationM * layout.k));
    const edge = sideViewY(layout, x, side);
    const vx = toViewX(layout, x);
    outer.push({ x: vx, y: edge });
    inner.push({ x: vx, y: side === "port" ? edge + depth : edge - depth });
  }
  const pts = [...outer, ...inner.reverse()];
  return `M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("L")}Z`;
}

export default function RamAim({
  spec,
  rammer,
  value,
  stopped,
  speed,
  sea = "olympic",
  onAim,
}: RamAimProps) {
  const uid = useId().replace(/:/g, "");
  const layout = useMemo(() => aimLayout(spec), [spec]);
  const room =
    layout.rooms.find((r) => r.id === value.hitId) ??
    layout.rooms.find((r) => r.id === defaultRamCompartmentId(spec)) ??
    roomAtX(layout, 0);
  const angleDeg = snapAimAngle(value.angleDeg);
  const { side } = value;
  const pose = arrowPose(layout, room, side, angleDeg);
  const svgRef = useRef<SVGSVGElement>(null);
  // Picture units per screen pixel: on a phone the picture shrinks, so the
  // handles grow in its units to stay a finger wide (`AIM_MIN_TOUCH_PX`).
  const [unitsPerPx, setUnitsPerPx] = useState(1);
  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      const w = svg.getBoundingClientRect().width;
      if (w > 0) setUnitsPerPx(layout.width / w);
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [layout.width]);
  const handleK = Math.max(
    1,
    (AIM_MIN_TOUCH_PX * unitsPerPx) / (2 * AIM_HANDLE_R)
  );
  const gripW = Math.max(72, AIM_MIN_TOUCH_PX * unitsPerPx);
  // Grown (a small screen), the handle stands out past her stern on a
  // short stem along her line, so it never hides the little ship; the
  // twist still turns her about her tip (the finger's line from it).
  const grown = handleK > 1;
  const stemFull = grown ? handleK * AIM_HANDLE_R * 1.15 : 0;
  const backLen = Math.hypot(
    pose.tail.x - pose.tip.x,
    pose.tail.y - pose.tip.y
  );
  const back =
    backLen > 0
      ? {
          x: (pose.tail.x - pose.tip.x) / backLen,
          y: (pose.tail.y - pose.tip.y) / backLen,
        }
      : { x: 0, y: 0 };
  // At her very ends at a shallow aim the stem shortens so the handle's
  // middle stays on the picture (else it hangs off the screen's edge).
  const stemRoom =
    back.x < 0
      ? pose.tail.x / -back.x
      : back.x > 0
        ? (layout.width - pose.tail.x) / back.x
        : Infinity;
  const stemM = Math.max(0, Math.min(stemFull, stemRoom));
  const handleAt =
    stemM > 0
      ? { x: pose.tail.x + back.x * stemM, y: pose.tail.y + back.y * stemM }
      : pose.tail;
  // The side words: a readable size on a phone.
  const labelSize = Math.max(22, AIM_MIN_LABEL_PX * unitsPerPx);
  // Grown, the picture stands taller (header): above and below her, room
  // for the handle at its farthest from her side. The side words sit in
  // its corners (the handle may pass over them), so a phone's picture
  // keeps no empty band for them and Go leaves the speed and sea in view.
  const padY = grown
    ? Math.max(
        0,
        Math.ceil(
          AIM_ARROW_LEN +
            stemFull +
            handleK * AIM_HANDLE_R +
            6 -
            (layout.cy - layout.halfB * layout.k)
        )
      )
    : 0;
  const viewH = layout.height + 2 * padY;
  // The aim as last reported, for the moves between two renders.
  const aimRef = useRef<RamAimValue>({ hitId: room.id, side, angleDeg });
  useLayoutEffect(() => {
    aimRef.current = { hitId: room.id, side, angleDeg };
  }, [room.id, side, angleDeg]);
  const drag = useRef<{
    mode: "move" | "twist";
    pointerId: number;
    /** The arrow's tip from the finger (view x) as it was grabbed. */
    dx: number;
  } | null>(null);
  const [dragging, setDragging] = useState<"move" | "twist" | null>(null);
  const [focus, setFocus] = useState<"arrow" | "twist" | null>(null);

  // The hole's preview: worked out once the aim rests (header).
  const liveKey = `${room.id}|${side}|${angleDeg}|${stopped ? 1 : 0}|${speed}|${sea}`;
  const [settled, setSettled] = useState(() => ({
    key: liveKey,
    hitId: room.id,
    side,
    angleDeg,
    stopped,
    speed,
    sea,
  }));
  useEffect(() => {
    if (dragging || settled.key === liveKey) return;
    const t = window.setTimeout(
      () =>
        setSettled({
          key: liveKey,
          hitId: room.id,
          side,
          angleDeg,
          stopped,
          speed,
          sea,
        }),
      AIM_SETTLE_MS
    );
    return () => window.clearTimeout(t);
  }, [
    dragging,
    liveKey,
    settled.key,
    room.id,
    side,
    angleDeg,
    stopped,
    speed,
    sea,
  ]);
  const preview = useMemo(
    () =>
      ramRun(spec.id, rammer, {
        hitCompartmentId: settled.hitId,
        side: settled.side,
        stopped: settled.stopped,
        angleDeg: settled.angleDeg,
        speed: settled.speed,
        sea: settled.sea,
      }),
    [spec.id, rammer, settled]
  );
  const stale = settled.key !== liveKey;
  const damage = preview.damage;
  const hitX =
    preview.target.rammer?.hitX ??
    layout.rooms.find((r) => r.id === settled.hitId)?.midX ??
    room.midX;
  const gash = gashSpan(layout, hitX, damage);

  const report = (next: RamAimValue) => {
    const now = aimRef.current;
    if (
      next.hitId === now.hitId &&
      next.side === now.side &&
      next.angleDeg === now.angleDeg
    )
      return;
    aimRef.current = next;
    onAim(next);
  };

  const toView = (e: PointerEvent<Element>): AimPoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const p = clientToView(
      svg.getBoundingClientRect(),
      layout.width,
      viewH,
      e.clientX,
      e.clientY
    );
    return { x: p.x, y: p.y - padY };
  };

  const moveTo = (p: AimPoint, dx: number) => {
    const x = Math.min(
      layout.x1,
      Math.max(layout.x0, fromViewX(layout, p.x + dx))
    );
    const now = aimRef.current;
    report({
      ...now,
      hitId: roomAtX(layout, x).id,
      side: sideFromViewY(layout, p.y, now.side),
    });
  };

  const twistTo = (p: AimPoint) => {
    const now = aimRef.current;
    const at = layout.rooms.find((r) => r.id === now.hitId) ?? room;
    const { tip } = arrowPose(layout, at, now.side, now.angleDeg);
    report({ ...now, angleDeg: angleFromHandle(tip, p, now.side) });
  };

  const begin = (
    e: PointerEvent<Element>,
    mode: "move" | "twist",
    dx: number
  ): boolean => {
    // One finger at a time; a mouse only with its main button.
    if (drag.current) return false;
    if (e.pointerType === "mouse" && e.button !== 0) return false;
    drag.current = { mode, pointerId: e.pointerId, dx };
    const svg = svgRef.current;
    if (svg && typeof svg.setPointerCapture === "function") {
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {
        // Not an active pointer (a synthetic event): moves still arrive.
      }
    }
    setDragging(mode);
    return true;
  };

  const end = (e: PointerEvent<Element>) => {
    if (drag.current?.pointerId !== e.pointerId) return;
    drag.current = null;
    setDragging(null);
  };

  const onSurfaceDown = (e: PointerEvent<SVGSVGElement>) => {
    const p = toView(e);
    if (!p || !begin(e, "move", 0)) return;
    e.preventDefault();
    moveTo(p, 0);
  };

  const onArrowDown = (e: PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    const p = toView(e);
    if (!p) return;
    if (begin(e, "move", pose.tip.x - p.x)) e.preventDefault();
  };

  const onTwistDown = (e: PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    if (begin(e, "twist", 0)) e.preventDefault();
  };

  const onSurfaceMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const p = toView(e);
    if (!p) return;
    if (d.mode === "move") moveTo(p, d.dx);
    else twistTo(p);
  };

  const onArrowKey = (e: KeyboardEvent<SVGGElement>) => {
    const now = aimRef.current;
    let next: RamAimValue | null = null;
    if (e.key === "ArrowLeft")
      next = { ...now, hitId: stepRoom(layout, now.hitId, -1).id };
    else if (e.key === "ArrowRight")
      next = { ...now, hitId: stepRoom(layout, now.hitId, 1).id };
    else if (e.key === "Home") next = { ...now, hitId: layout.rooms[0].id };
    else if (e.key === "End")
      next = { ...now, hitId: layout.rooms[layout.rooms.length - 1].id };
    else if (e.key === "ArrowUp") next = { ...now, side: "port" };
    else if (e.key === "ArrowDown") next = { ...now, side: "starboard" };
    if (!next) return;
    e.preventDefault();
    report(next);
  };

  const onTwistKey = (e: KeyboardEvent<SVGGElement>) => {
    const now = aimRef.current;
    const step: Record<string, number> = {
      ArrowRight: AIM_ANGLE_STEP_DEG,
      ArrowUp: AIM_ANGLE_STEP_DEG,
      ArrowLeft: -AIM_ANGLE_STEP_DEG,
      ArrowDown: -AIM_ANGLE_STEP_DEG,
      PageUp: AIM_ANGLE_STEP_DEG * 3,
      PageDown: -AIM_ANGLE_STEP_DEG * 3,
    };
    let angle: number | null = null;
    if (e.key === "Home") angle = RAM_ANGLE_MIN_DEG;
    else if (e.key === "End") angle = RAM_ANGLE_MAX_DEG;
    else if (step[e.key] !== undefined)
      angle = snapAimAngle(now.angleDeg + step[e.key]);
    if (angle === null) return;
    e.preventDefault();
    report({ ...now, angleDeg: angle });
  };

  const r = `the ${shortNameOf(getShip(rammer))}`;
  const roomIndex = layout.rooms.findIndex((x) => x.id === room.id);
  const wakes = WAKES[speed];
  const labelY = grown
    ? {
        port: -padY + 4 + labelSize,
        starboard: layout.height + padY - labelSize * 0.55,
      }
    : { port: 26, starboard: layout.height - 12 };
  const words = aimWords(angleDeg);
  const result = stale
    ? "…"
    : gash && damage
      ? damage.hole.underwaterM2 < 0.5
        ? `Red: the hole (${Math.round(damage.gashLengthM)} m long), high above the water`
        : `Red: the hole (${Math.round(damage.gashLengthM)} m long)`
      : "Just a bump: no hole";

  return (
    <div
      data-testid="shipwreck-ram-aim"
      data-angle={angleDeg}
      data-hit={room.id}
      data-side={side}
      data-speed={speed}
      data-holed={stale ? undefined : String(gash !== null)}
      data-stale={stale ? "true" : undefined}
      className="flex flex-col gap-1"
    >
      <svg
        ref={svgRef}
        viewBox={`0 ${-padY} ${layout.width} ${viewH}`}
        role="group"
        aria-label={`${fullNameOf(spec)} from above, bow to the right, and ${r} aiming at her ${sideWord(side)} side. Drag ${r} to move where she hits; turn the round handle to change her angle.`}
        onPointerDown={onSurfaceDown}
        onPointerMove={onSurfaceMove}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        className="block h-auto w-full overflow-visible touch-none select-none [@media(max-height:800px)]:max-h-[42vh] [@media(max-width:480px)_and_(max-height:800px)]:max-h-[26vh]"
      >
        <defs>
          <clipPath id={`${uid}-hull`}>
            <path d={layout.outline} />
          </clipPath>
        </defs>
        <rect
          y={-padY}
          width={layout.width}
          height={viewH}
          rx={18}
          fill="#0c4a6e"
          fillOpacity={0.35}
        />
        {/* Which side is which: her left (port) at the top. */}
        {(["port", "starboard"] as const).map((s) => (
          <text
            key={s}
            x={16}
            y={labelY[s]}
            fontSize={labelSize}
            fontWeight={600}
            fill={s === side ? "#fde68a" : "#94a3b8"}
            pointerEvents="none"
          >
            {s === "port" ? "Left side" : "Right side"}
          </text>
        ))}
        {/* Her bow's word, stepped off her line to the side away from
            the rammer, so a blow from ahead (up to 160°) never hides it. */}
        <text
          x={toViewX(layout, layout.x1) + 10}
          y={
            layout.cy +
            labelSize * 0.36 +
            (angleDeg > 90 ? (side === "port" ? 1 : -1) * labelSize * 0.9 : 0)
          }
          fontSize={labelSize}
          fontWeight={600}
          fill="#cbd5e1"
          pointerEvents="none"
        >
          Bow
        </text>
        <path
          d={layout.outline}
          fill="#1e293b"
          stroke="#cbd5e1"
          strokeWidth={2.5}
        />
        <g clipPath={`url(#${uid}-hull)`} pointerEvents="none">
          {/* The room her bow hits. */}
          <rect
            data-testid="shipwreck-ram-aim-room"
            x={toViewX(layout, room.fromX)}
            y={layout.cy - layout.halfB * layout.k}
            width={(room.toX - room.fromX) * layout.k}
            height={layout.halfB * layout.k * 2}
            fill="#fbbf24"
            fillOpacity={0.28}
          />
          {layout.bulkheads.map((x) => (
            <line
              key={x}
              x1={x}
              x2={x}
              y1={layout.cy - layout.halfB * layout.k}
              y2={layout.cy + layout.halfB * layout.k}
              stroke="#e2e8f0"
              strokeOpacity={0.35}
              strokeWidth={1.5}
            />
          ))}
        </g>
        {gash && damage ? (
          <path
            data-testid="shipwreck-ram-aim-gash"
            d={gashPath(layout, gash, settled.side, damage.penetrationM)}
            fill="#ef4444"
            stroke="#fca5a5"
            strokeWidth={1.5}
            opacity={stale ? 0.35 : 1}
            pointerEvents="none"
          />
        ) : null}
        {/* The rammer: a little ship along her course, bow tip on the side. */}
        <g
          data-testid="shipwreck-ram-aim-arrow"
          role="slider"
          tabIndex={0}
          aria-label={`Where ${r}'s bow hits`}
          aria-orientation="horizontal"
          aria-valuemin={1}
          aria-valuemax={layout.rooms.length}
          aria-valuenow={roomIndex + 1}
          aria-valuetext={`${spotLabel(spec, room.id)}, her ${sideWord(side)} side`}
          transform={`translate(${pose.tail.x.toFixed(1)} ${pose.tail.y.toFixed(1)}) rotate(${pose.headingDeg.toFixed(1)})`}
          onPointerDown={onArrowDown}
          onKeyDown={onArrowKey}
          onFocus={() => setFocus("arrow")}
          onBlur={() => setFocus(null)}
          className="cursor-grab outline-none"
        >
          {/* A finger-wide grip along her. */}
          <line
            x1={0}
            x2={AIM_ARROW_LEN}
            y1={0}
            y2={0}
            stroke="transparent"
            strokeWidth={gripW}
          />
          {/* Her speed: one, two or three wake lines down each side. */}
          {Array.from({ length: wakes }, (_, i) =>
            [-1, 1].map((s) => {
              const y = s * (HULL_W / 2 + 7 + i * 7);
              const x = AIM_HANDLE_R + 4;
              return (
                <line
                  key={`${i}${s}`}
                  x1={x}
                  x2={x + 46 - i * 10}
                  y1={y}
                  y2={y}
                  stroke="#e0f2fe"
                  strokeOpacity={0.85}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              );
            })
          )}
          <path
            d={HULL_PATH}
            fill="#f59e0b"
            stroke={
              focus === "arrow" || dragging === "move" ? "#7dd3fc" : "#fffbeb"
            }
            strokeWidth={focus === "arrow" || dragging === "move" ? 5 : 2.5}
          />
          <rect
            x={AIM_ARROW_LEN * 0.32}
            y={-HULL_W / 4}
            width={AIM_ARROW_LEN * 0.22}
            height={HULL_W / 2}
            rx={3}
            fill="#fffbeb"
            fillOpacity={0.85}
          />
        </g>
        {/* The twist handle at her stern: the arrow turns about its tip. */}
        {stemM > 0 ? (
          <line
            x1={pose.tail.x}
            y1={pose.tail.y}
            x2={handleAt.x}
            y2={handleAt.y}
            stroke="#f0f9ff"
            strokeOpacity={0.8}
            strokeWidth={3 * handleK}
            strokeLinecap="round"
            pointerEvents="none"
          />
        ) : null}
        <g
          data-testid="shipwreck-ram-aim-twist"
          role="slider"
          tabIndex={0}
          aria-label={`Turn ${r}: the angle she hits at`}
          aria-orientation="horizontal"
          aria-valuemin={RAM_ANGLE_MIN_DEG}
          aria-valuemax={RAM_ANGLE_MAX_DEG}
          aria-valuenow={angleDeg}
          aria-valuetext={`${angleDeg} degrees: ${words.toLowerCase()}`}
          transform={`translate(${handleAt.x.toFixed(1)} ${handleAt.y.toFixed(1)}) scale(${handleK.toFixed(3)})`}
          onPointerDown={onTwistDown}
          onKeyDown={onTwistKey}
          onFocus={() => setFocus("twist")}
          onBlur={() => setFocus(null)}
          className="cursor-grab outline-none"
        >
          <circle r={AIM_HANDLE_R * 1.4} fill="transparent" />
          <circle
            r={AIM_HANDLE_R}
            fill="#0ea5e9"
            stroke={
              focus === "twist" || dragging === "twist" ? "#fde68a" : "#f0f9ff"
            }
            strokeWidth={focus === "twist" || dragging === "twist" ? 6 : 3}
          />
          {/* Two curved arrows: "turn me". */}
          <g
            fill="none"
            stroke="#f0f9ff"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M-16,-6A17,17 0 0 1 12,-12M12,-12l-1,-9M12,-12l-9,1" />
            <path d="M16,6A17,17 0 0 1 -12,12M-12,12l1,9M-12,12l9,-1" />
          </g>
        </g>
        {/* A dent (no hole): a ring over her bow tip, drawn last so the
            little ship never hides it. */}
        {!(gash && damage) && !stale ? (
          <circle
            data-testid="shipwreck-ram-aim-dent"
            cx={pose.tip.x}
            cy={pose.tip.y}
            r={12}
            fill="none"
            stroke="#fbbf24"
            strokeWidth={4}
            pointerEvents="none"
          />
        ) : null}
      </svg>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
        <p
          data-testid="shipwreck-ram-aim-words"
          className="text-lg font-semibold text-white sm:text-xl"
        >
          {words}
        </p>
        <p className="text-base font-semibold text-slate-200 sm:text-lg">
          {result}
        </p>
      </div>
    </div>
  );
}
