import { funnelPaintOf, type ShipSpec } from "@/lib/shipwreck/ships/types";

/**
 * A small side picture of a ship from her own data (bow to the right): her
 * hull to the deck edge, her superstructure and her funnels, so each card
 * shows which ship it is without reading (one tall funnel, four, or a
 * laker's long low hull).
 */
interface ShipPictureProps {
  spec: ShipSpec;
  /** Her livery (null: hers): the funnels' paint. */
  livery?: string | null;
  /** Its size (default: the title chips'). */
  className?: string;
  /**
   * Her colours, CSS (the sticker book's: her livery's hull and funnels on
   * a white superstructure). Missing: the title's greys and her funnel
   * paint.
   */
  colors?: { hull: string; upper: string; funnel: string };
}

/** How much of a sailing ship's mast height her picture draws. */
const MAST_SHARE = 0.6;

export default function ShipPicture({
  spec,
  livery = null,
  className = "h-4 w-auto max-w-20 sm:h-5",
  colors,
}: ShipPictureProps) {
  const funnelPaint = funnelPaintOf(spec, livery);
  const x0 = spec.stations[0].x;
  const x1 = spec.stations[spec.stations.length - 1].x;
  // A sailing ship's masts, drawn at MAST_SHARE of their height so her
  // hull stays big in a small chip (her real rig is as tall as she is
  // long).
  const masts = (spec.sailMasts ?? []).map((m) => {
    const deck = spec.sheerZ(m.x);
    return { x: m.x, deck, topZ: deck + (m.topZ - deck) * MAST_SHARE };
  });
  const top = Math.max(
    ...spec.funnels.map((f) => f.topZ),
    ...masts.map((m) => m.topZ),
    ...spec.superstructure.map((b) =>
      Math.max(b.topZ, ...(b.outline ?? []).map(([, z]) => z))
    ),
    ...spec.stations.map((st) => spec.sheerZ(st.x))
  );
  // One scale for every ship: a longer ship is a longer picture. A small
  // boat's is bigger (her picture is as high as theirs either way), or the
  // rounding here would lose her shape.
  const S = spec.smallCraft ? 4.2 : 0.42;
  const W = (x1 - x0) * S;
  const H = top * S;
  const X = (x: number) => (x - x0) * S;
  const Z = (z: number) => (top - z) * S;
  const keel = spec.stations.map(
    (st) => `${X(st.x).toFixed(1)},${Z(st.offsets[0][0]).toFixed(1)}`
  );
  const sheer = spec.stations.map(
    (st) => `${X(st.x).toFixed(1)},${Z(spec.sheerZ(st.x)).toFixed(1)}`
  );
  return (
    <svg
      viewBox={`0 0 ${W.toFixed(1)} ${H.toFixed(1)}`}
      aria-hidden="true"
      data-testid={`shipwreck-ship-picture-${spec.id}`}
      className={className}
    >
      {spec.superstructure.map((b, i) => {
        const paint = {
          // A carrier's hangar and island in her hull's colour, so her
          // flat top reads.
          className: colors
            ? undefined
            : b.pictureHull
              ? "fill-slate-400"
              : "fill-slate-200",
          fill: b.pictureHull ? colors?.hull : colors?.upper,
        };
        return b.outline ? (
          <polygon
            key={`s${i}`}
            points={b.outline
              .map(([x, z]) => `${X(x).toFixed(1)},${Z(z).toFixed(1)}`)
              .join(" ")}
            {...paint}
          />
        ) : (
          <rect
            key={`s${i}`}
            x={X(b.fromX)}
            y={Z(b.topZ)}
            width={(b.toX - b.fromX) * S}
            height={(b.topZ - spec.sheerZ((b.fromX + b.toX) / 2)) * S + 0.5}
            {...paint}
          />
        );
      })}
      {spec.funnels.map((f, i) => (
        <rect
          key={`f${i}`}
          data-funnel={i}
          x={X(f.x - (f.lengthM ?? 5) / 2)}
          y={Z(f.topZ)}
          width={(f.lengthM ?? 5) * S}
          height={(f.topZ - f.baseZ) * S + 2}
          // Her own funnel paint in her livery (the Carpathia's 1918
          // grey), else buff.
          fill={
            colors
              ? colors.funnel
              : funnelPaint
                ? `#${funnelPaint.funnel.toString(16).padStart(6, "0")}`
                : "#e0a85a"
          }
        />
      ))}
      {/* A sailing ship's masts (the Vasa's), each with two yards. */}
      {masts.map((m, i) => {
        const { deck } = m;
        const tall = m.topZ - deck;
        return (
          <g
            key={`m${i}`}
            data-mast={i}
            className={colors ? undefined : "stroke-slate-300"}
            stroke={colors?.upper}
            strokeLinecap="round"
          >
            <line
              x1={X(m.x)}
              y1={Z(deck)}
              x2={X(m.x)}
              y2={Z(m.topZ)}
              strokeWidth={1.2}
            />
            {[0.45, 0.8].map((k) => (
              <line
                key={k}
                x1={X(m.x - tall * (0.4 - k * 0.2))}
                y1={Z(deck + tall * k)}
                x2={X(m.x + tall * (0.4 - k * 0.2))}
                y2={Z(deck + tall * k)}
                strokeWidth={1}
              />
            ))}
          </g>
        );
      })}
      <path
        d={`M${sheer.join("L")}L${[...keel].reverse().join("L")}Z`}
        className={colors ? undefined : "fill-slate-400"}
        fill={colors?.hull}
      />
    </svg>
  );
}
