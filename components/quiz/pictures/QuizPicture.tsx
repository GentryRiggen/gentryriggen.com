import type { Coin, Picture } from "@/lib/quiz/types";
import { DISPLAY } from "../look";
import { handAngles, layCoins, lineTicks, onCircle } from "./geometry";

interface QuizPictureProps {
  picture: Picture;
  /** Never what it shows: that would be the answer. */
  label: string;
  className?: string;
}

type Of<K extends Picture["kind"]> = Extract<Picture, { kind: K }>;

const INK = "fill-none stroke-dunno-ink";

function Clock({ hour, minute }: Of<"clock">) {
  const angles = handAngles(hour, minute);
  const [hx, hy] = onCircle(100, 100, 36, angles.hour);
  const [mx, my] = onCircle(100, 100, 55, angles.minute);
  return (
    <>
      <circle
        cx="100"
        cy="100"
        r="94"
        className="fill-dunno-page stroke-dunno-ink"
        strokeWidth="4.5"
      />
      {Array.from({ length: 60 }, (_, i) => {
        const isHour = i % 5 === 0;
        const [x1, y1] = onCircle(100, 100, 89, i * 6);
        const [x2, y2] = onCircle(100, 100, isHour ? 81 : 85, i * 6);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            className="stroke-dunno-ink"
            strokeWidth={isHour ? 3.4 : 1.4}
          />
        );
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = onCircle(100, 100, 69, (i + 1) * 30);
        return (
          <text
            key={i}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            className={`fill-dunno-ink text-[19px] font-semibold ${DISPLAY}`}
          >
            {i + 1}
          </text>
        );
      })}
      <line
        data-hand="hour"
        x1="100"
        y1="100"
        x2={hx}
        y2={hy}
        className="stroke-dunno-ink"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <line
        data-hand="minute"
        x1="100"
        y1="100"
        x2={mx}
        y2={my}
        className="stroke-dunno-ink"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="100" cy="100" r="6.5" className="fill-dunno-ink" />
    </>
  );
}

function TenFrame({ filled }: Of<"tenFrame">) {
  return (
    <>
      <rect
        x="3"
        y="3"
        width="300"
        height="120"
        rx="14"
        className="fill-dunno-page stroke-dunno-ink"
        strokeWidth="4"
      />
      <path
        d="M63 3V123M123 3V123M183 3V123M243 3V123M3 63H303"
        className={INK}
        strokeWidth="2.5"
      />
      {Array.from({ length: filled }, (_, i) => (
        <circle
          key={i}
          data-counter=""
          cx={33 + (i % 5) * 60}
          cy={33 + Math.floor(i / 5) * 60}
          r="20"
          className="fill-dunno-body"
        />
      ))}
    </>
  );
}

function ArrayDots({ rows, columns }: Of<"array">) {
  return Array.from({ length: rows * columns }, (_, i) => (
    <rect
      key={i}
      data-counter=""
      x={4 + (i % columns) * 36}
      y={4 + Math.floor(i / columns) * 36}
      width="26"
      height="26"
      rx="8"
      className="fill-dunno-body"
    />
  ));
}

const BAR = { width: 480, height: 84 };

function FractionBar({ parts, shaded }: Of<"fractionBar">) {
  const width = BAR.width / parts;
  return Array.from({ length: parts }, (_, i) => (
    <rect
      key={i}
      data-part={i < shaded ? "shaded" : "empty"}
      x={3 + i * width}
      y="3"
      width={width}
      height={BAR.height}
      className={`stroke-dunno-ink ${i < shaded ? "fill-dunno-body" : "fill-dunno-page"}`}
      strokeWidth="4"
    />
  ));
}

const LINE = { left: 26, width: 548 };

function NumberLine({ from, to, marks }: Of<"numberLine">) {
  const at = (n: number) => LINE.left + ((n - from) / (to - from)) * LINE.width;
  const { labels, ticks } = lineTicks(from, to);
  return (
    <>
      <line
        x1={LINE.left - 14}
        x2={LINE.left + LINE.width + 14}
        y1="40"
        y2="40"
        className="stroke-dunno-ink"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {ticks.map((n) => {
        const half = labels.includes(n) ? 13 : 7;
        return (
          <line
            key={n}
            x1={at(n)}
            x2={at(n)}
            y1={40 - half}
            y2={40 + half}
            className="stroke-dunno-ink"
            strokeWidth={labels.includes(n) ? 4 : 2}
            strokeLinecap="round"
          />
        );
      })}
      {marks.map((n) => (
        <circle
          key={n}
          data-mark={n}
          cx={at(n)}
          cy="40"
          r="14"
          className="fill-dunno-sun stroke-dunno-ink"
          strokeWidth="4.5"
        />
      ))}
      {labels.map((n) => (
        <text
          key={n}
          x={at(n)}
          y="84"
          textAnchor="middle"
          className={`fill-dunno-ink text-[25px] font-semibold ${DISPLAY}`}
        >
          {n}
        </text>
      ))}
    </>
  );
}

/** As the coins themselves say it, not as a number. */
const COIN_WORDS: Record<Coin, [string, string]> = {
  penny: ["ONE", "CENT"],
  nickel: ["FIVE", "CENTS"],
  dime: ["ONE", "DIME"],
  quarter: ["QUARTER", "DOLLAR"],
};

function Coins({ coins }: Of<"coins">) {
  return layCoins(coins).placed.map(({ coin, radius, cx, cy }, i) => (
    <g key={i} data-coin={coin}>
      <circle
        cx={cx}
        cy={cy}
        r={radius - 0.35}
        className={`stroke-dunno-ink ${coin === "penny" ? "fill-[#d98d5f]" : "fill-[#d3d9db]"}`}
        strokeWidth="0.7"
      />
      {/* Dimes and quarters have ridges round the edge. */}
      <circle
        cx={cx}
        cy={cy}
        r={radius - 1.5}
        className={INK}
        strokeWidth={coin === "dime" || coin === "quarter" ? 0.9 : 0.35}
        strokeDasharray={
          coin === "dime" || coin === "quarter" ? "0.45 0.75" : undefined
        }
      />
      {COIN_WORDS[coin].map((word, row) => (
        <text
          key={word}
          x={cx}
          y={cy + (row === 0 ? -0.5 : 3.5)}
          textAnchor="middle"
          className={`fill-dunno-ink text-[3.4px] font-bold ${DISPLAY}`}
        >
          {word}
        </text>
      ))}
    </g>
  ));
}

function draw(picture: Picture): { box: string; drawing: React.ReactNode } {
  switch (picture.kind) {
    case "clock":
      return { box: "0 0 200 200", drawing: <Clock {...picture} /> };
    case "tenFrame":
      return { box: "0 0 306 126", drawing: <TenFrame {...picture} /> };
    case "array": {
      const { rows, columns } = picture;
      return {
        box: `0 0 ${columns * 36 - 2} ${rows * 36 - 2}`,
        drawing: <ArrayDots {...picture} />,
      };
    }
    case "fractionBar":
      return {
        box: `0 0 ${BAR.width + 6} ${BAR.height + 6}`,
        drawing: <FractionBar {...picture} />,
      };
    case "numberLine":
      return { box: "0 0 600 94", drawing: <NumberLine {...picture} /> };
    case "coins": {
      const { width, height } = layCoins(picture.coins);
      return {
        box: `0 0 ${width} ${height}`,
        drawing: <Coins {...picture} />,
      };
    }
  }
}

/** Every picture a question can have, drawn from its numbers alone. */
export default function QuizPicture({
  picture,
  label,
  className = "",
}: QuizPictureProps) {
  const { box, drawing } = draw(picture);
  return (
    <svg
      viewBox={box}
      role="img"
      aria-label={label}
      data-picture={picture.kind}
      className={className}
    >
      {drawing}
    </svg>
  );
}
