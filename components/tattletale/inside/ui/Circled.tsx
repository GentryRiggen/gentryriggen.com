import type { Mark } from "@/lib/tattletale/inside/types";
import type { Exposure } from "../engine/booth";

interface CircledProps {
  photo: Exposure;
  /** What gave you away, or none: only where you were. */
  why?: Mark["why"];
  /** Her pencil has come down. */
  isOn: boolean;
}

export const PENCIL = "#e8402c";

/** Round and a bit more, as anybody draws one. */
export function loop(x: number, y: number, rx: number, ry: number): string {
  const at = (a: number, k: number) =>
    `${(x + Math.cos(a) * rx * k).toFixed(1)} ${(y + Math.sin(a) * ry * k).toFixed(1)}`;
  const dots = Array.from({ length: 30 }, (_, i) => {
    const a = -2.2 + (i / 29) * (Math.PI * 2 + 0.5);
    return at(a, 1 + i * 0.0035 + Math.sin(a * 2) * 0.02);
  });
  return `M${dots.join("L")}`;
}

/** What her pencil adds, for what it was that gave you away. */
function more(why: Mark["why"], x: number, y: number, rx: number, ry: number) {
  if (why === "turned") {
    const [l, r, b] = [x - rx * 0.7, x + rx * 0.7, y + ry + 9];
    return `M${l} ${b}Q${x} ${b + 12} ${r} ${b}M${r - 7} ${b - 2}L${r} ${b}L${r - 2} ${b + 8}`;
  }
  if (why === "ground") {
    const b = y + ry + 7;
    const w = rx * 0.45;
    return `M${x - w * 2} ${b}q${w / 2} -6 ${w} 0t${w} 0t${w} 0t${w} 0`;
  }
  return "";
}

/** Gran's red pencil over the photo: where you were, and what gave it away. */
export default function Circled({ photo, why = "none", isOn }: CircledProps) {
  const { box, trace } = photo;
  if (!box) return null;
  const { w, h } = trace;
  const x = (box.x + box.w / 2) * w;
  const y = (box.y + box.h / 2) * h;
  const rx = Math.max(16, (box.w * w) / 2 + 11);
  const ry = Math.max(16, (box.h * h) / 2 + 11);
  const extra = more(why, x, y, rx, ry);
  const draw = `[stroke-dasharray:1] transition-[stroke-dashoffset] motion-reduce:transition-none ${isOn ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1]"}`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      data-testid="circled"
      className="pointer-events-none absolute inset-0 size-full"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {why === "color" && (
        <path
          d={trace.hard
            .map((i) => `M${i % w} ${h - 1 - ((i / w) | 0)}h.01`)
            .join("")}
          stroke="#fff2b8"
          strokeWidth="2.6"
          className={`drop-shadow-[0_0_3px_#ffd76a] transition-opacity delay-500 duration-500 ${isOn ? "opacity-90" : "opacity-0"}`}
        />
      )}
      {why === "alone" &&
        [-1, 1].map((s) => (
          <ellipse
            key={s}
            cx={x + s * (rx * 2 + 6)}
            cy={y}
            rx={rx * 0.8}
            ry={ry * 0.8}
            stroke={PENCIL}
            strokeWidth="1.6"
            strokeDasharray="1 6"
            className={`transition-opacity delay-500 duration-300 ${isOn ? "opacity-90" : "opacity-0"}`}
          />
        ))}
      <path
        d={loop(x, y, rx, ry)}
        pathLength={1}
        stroke={PENCIL}
        strokeWidth="2.8"
        className={`${draw} duration-500 ${isOn ? "opacity-95" : "opacity-0"}`}
      />
      {extra && (
        <path
          d={extra}
          pathLength={1}
          stroke={PENCIL}
          strokeWidth="2.6"
          className={`${draw} delay-400 duration-400 ${isOn ? "opacity-95" : "opacity-0"}`}
        />
      )}
    </svg>
  );
}
