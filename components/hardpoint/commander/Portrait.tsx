import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";

/**
 * The commanders and the four faction leaders as flat SVG busts in the icon's style: dark #1a2028
 * silhouettes, gunmetal face plates, steel trim and one glowing accent each.
 * Shared parts (eyes, mouth, the slump and sparks of defeat) take the
 * expression; each commander only draws their own helmet and kit.
 */

const DARK = "fill-[#1a2028]";
const GUNMETAL = "fill-[#3b4754]";
const STEEL = "fill-[#64748b]";
const PALE = "fill-[#cbd5e1]";
const VOID = "fill-[#0b0f14]";

interface Accent {
  fill: string;
  stroke: string;
}

const ACCENT: Record<CommanderId, Accent> = {
  brix: { fill: "fill-[#f59e0b]", stroke: "stroke-[#f59e0b]" },
  okoro: { fill: "fill-[#2dd4bf]", stroke: "stroke-[#2dd4bf]" },
  rook: { fill: "fill-[#7dd3fc]", stroke: "stroke-[#7dd3fc]" },
  harrow: { fill: "fill-[#a3e635]", stroke: "stroke-[#a3e635]" },
  varga: { fill: "fill-[#fb923c]", stroke: "stroke-[#fb923c]" },
  kessra: { fill: "fill-[#a5f3fc]", stroke: "stroke-[#a5f3fc]" },
  vane: { fill: "fill-[#e8c872]", stroke: "stroke-[#e8c872]" },
  rattle: { fill: "fill-[#f97316]", stroke: "stroke-[#f97316]" },
  wren: { fill: "fill-[#5eead4]", stroke: "stroke-[#5eead4]" },
  pell: { fill: "fill-[#60a5fa]", stroke: "stroke-[#60a5fa]" },
};

/**
 * A portrait standing on the bottom of its tile (shoulders cut off by the
 * tile's edge). Decorative: taps go to whatever holds it.
 */
export const PORTRAIT_FILL =
  "pointer-events-none absolute inset-x-0 bottom-0 w-full";

/** The tile behind a portrait: steel, tinted to the commander. */
export const PORTRAIT_TILE: Record<CommanderId, string> = {
  brix: "bg-gradient-to-b from-[#f5efe2] to-[#cdbf9f]",
  okoro: "bg-gradient-to-b from-[#e6f4f1] to-[#a9c6c0]",
  rook: "bg-gradient-to-b from-[#eef5fa] to-[#b4c6d3]",
  harrow: "bg-gradient-to-b from-[#eef3e4] to-[#b3c09a]",
  varga: "bg-gradient-to-b from-[#f8ece2] to-[#d4b49a]",
  kessra: "bg-gradient-to-b from-[#f3e3e6] to-[#b98a92]",
  vane: "bg-gradient-to-b from-[#f1e4d6] to-[#b98577]",
  rattle: "bg-gradient-to-b from-[#f6e6dc] to-[#cf9f86]",
  wren: "bg-gradient-to-b from-[#e2ecea] to-[#93aaa6]",
  pell: "bg-gradient-to-b from-[#eaf1f8] to-[#a8bdd3]",
};

interface EyeProps {
  x: number;
  y: number;
  /** -1 for the eye on the left (as seen), 1 for the right. */
  side: -1 | 1;
  w: number;
  expression: Expression;
  accent: Accent;
}

/** One eye light, its shape the expression. */
function Eye({ x, y, side, w, expression, accent }: EyeProps) {
  const h = w / 2;
  switch (expression) {
    case "smug": {
      // Half-lidded: a flat lid, the outer corner a touch higher.
      const outer = x + side * h;
      const inner = x - side * h;
      return (
        <polygon
          points={`${inner},${y - 0.6} ${outer},${y - 1.6} ${outer},${y + 1.2} ${inner},${y + 1.2}`}
          className={accent.fill}
        />
      );
    }
    case "angry": {
      // Slanted down toward the nose.
      const outer = x + side * h;
      const inner = x - side * h;
      return (
        <polygon
          points={`${outer},${y - 2.6} ${inner},${y + 0.2} ${inner},${y + 1.8} ${outer},${y + 1.8}`}
          className={accent.fill}
        />
      );
    }
    case "rattled":
      return (
        <g className="hp-flicker">
          <circle cx={x} cy={y} r={w * 0.36} className={accent.fill} />
          <circle cx={x} cy={y} r={w * 0.14} className={VOID} />
        </g>
      );
    case "gloat":
      return (
        <path
          d={`M${x - h} ${y + 1.6} Q${x} ${y - 3.2} ${x + h} ${y + 1.6}`}
          strokeWidth={2.2}
          strokeLinecap="round"
          className={`fill-none ${accent.stroke}`}
        />
      );
    case "defeated":
      return (
        <g strokeWidth={1.6} strokeLinecap="round" className="stroke-[#64748b]">
          <line x1={x - h * 0.8} y1={y - 1.8} x2={x + h * 0.8} y2={y + 1.8} />
          <line x1={x - h * 0.8} y1={y + 1.8} x2={x + h * 0.8} y2={y - 1.8} />
        </g>
      );
  }
}

interface EyesProps {
  x: number;
  y: number;
  /** Centre to centre. */
  gap: number;
  w: number;
  expression: Expression;
  accent: Accent;
}

function Eyes({ x, y, gap, w, expression, accent }: EyesProps) {
  return (
    <>
      <Eye
        x={x - gap / 2}
        y={y}
        side={-1}
        w={w}
        expression={expression}
        accent={accent}
      />
      <Eye
        x={x + gap / 2}
        y={y}
        side={1}
        w={w}
        expression={expression}
        accent={accent}
      />
    </>
  );
}

interface MouthProps {
  x: number;
  y: number;
  w: number;
  expression: Expression;
  /** Stroke class: light on a dark face, dark on a pale one. */
  tone?: string;
}

/** The mouth or jaw grille. */
function Mouth({ x, y, w, expression, tone = "stroke-[#cbd5e1]" }: MouthProps) {
  const h = w / 2;
  const line = {
    fill: "none",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: tone,
  };
  switch (expression) {
    case "smug":
      return (
        <path
          d={`M${x - h} ${y} Q${x} ${y + 1.2} ${x + h} ${y - 2}`}
          {...line}
        />
      );
    case "angry":
      return (
        <g>
          <rect
            x={x - h}
            y={y - 1.6}
            width={w}
            height={3.6}
            rx={0.8}
            className={VOID}
          />
          <path
            d={`M${x - h} ${y + 0.2} H${x + h} M${x - h / 2} ${y - 1.6} V${y + 2} M${x} ${y - 1.6} V${y + 2} M${x + h / 2} ${y - 1.6} V${y + 2}`}
            {...line}
            strokeWidth={0.8}
          />
        </g>
      );
    case "rattled":
      return (
        <path
          d={`M${x - h} ${y} q${w / 8} -1.4 ${w / 4} 0 t${w / 4} 0 t${w / 4} 0 t${w / 4} 0`}
          {...line}
        />
      );
    case "gloat":
      return (
        <g>
          <path
            d={`M${x - h} ${y - 1.5} Q${x} ${y + 5} ${x + h} ${y - 1.5} Z`}
            strokeWidth={1}
            strokeLinejoin="round"
            className={`${VOID} ${tone}`}
          />
          <path
            d={`M${x - h + 1} ${y - 0.7} H${x + h - 1}`}
            {...line}
            strokeWidth={1.2}
            className="stroke-[#f8fafc]"
          />
        </g>
      );
    case "defeated":
      return (
        <path
          d={`M${x - h} ${y + 1.5} Q${x} ${y - 1.5} ${x + h} ${y + 1.5}`}
          {...line}
        />
      );
  }
}

/** The head's pose for an expression, about the neck. */
const POSE: Record<Expression, string | undefined> = {
  smug: undefined,
  angry: "translate(0 1)",
  rattled: "rotate(-4 32 44)",
  gloat: "rotate(-4 32 44) translate(0 -1)",
  defeated: "rotate(10 32 44) translate(1 4)",
};

/** Over the head, by expression: a vein mark, a sweat drop, the wreck. */
function Overlay({ expression }: { expression: Expression }) {
  switch (expression) {
    case "angry":
      return (
        <g
          strokeWidth={1.6}
          strokeLinecap="round"
          className="fill-none stroke-[#ef4444]"
        >
          <path d="M51 6 q2 2 0 4 M55 6 q-2 2 0 4 M51 14 q2 -2 4 0 M51 10 q2 2 4 0" />
        </g>
      );
    case "rattled":
      return (
        <g>
          <path
            d="M52 14 Q49 19 52 21 Q55 19 52 14 Z"
            className="fill-[#7dd3fc]"
          />
          <path
            d="M10 12 l2 3 l3 -1 l-2 3 l2 3 l-3 -1 l-2 3 l0 -3 l-3 -1 l3 -1 z"
            className="hp-flicker fill-[#ffc145]"
          />
        </g>
      );
    case "defeated":
      return (
        <g>
          <circle cx={14} cy={10} r={4} className="fill-[#64748b]/60" />
          <circle cx={19} cy={6} r={3} className="fill-[#64748b]/45" />
          <circle cx={11} cy={4} r={2.4} className="fill-[#64748b]/35" />
          <path
            d="M50 8 l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 z"
            className="hp-twinkle origin-center fill-[#ffc145] [transform-box:fill-box]"
          />
          <path
            d="M56 22 l1 2.5 l2.5 1 l-2.5 1 l-1 2.5 l-1 -2.5 l-2.5 -1 l2.5 -1 z"
            className="hp-twinkle origin-center fill-[#f59e0b] [animation-delay:400ms] [transform-box:fill-box]"
          />
        </g>
      );
    default:
      return null;
  }
}

/** A cracked visor, drawn over the face when defeated. */
function Crack({ d }: { d: string }) {
  return (
    <path
      d={d}
      fill="none"
      strokeWidth={1.1}
      strokeLinejoin="round"
      className="stroke-[#f8fafc]"
    />
  );
}

interface ArtProps {
  expression: Expression;
  accent: Accent;
}

interface Drawn {
  /** Shoulders, chest and insignia: they don't move. */
  bust: React.ReactNode;
  /** The head: posed by the expression. */
  head: React.ReactNode;
}

/** Sergeant Brix: a dented bucket helm, welding goggles, a scrap patch. */
function brix({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M0 64 V54 Q2 46 14 44 H50 Q62 46 64 54 V64 Z"
          className={DARK}
        />
        <rect x={22} y={36} width={20} height={10} className={GUNMETAL} />
        <g
          strokeWidth={2.2}
          strokeLinejoin="round"
          className={`fill-none ${accent.stroke}`}
        >
          <polyline points="5,55 10,51 15,55" />
          <polyline points="5,60 10,56 15,60" />
        </g>
        <g transform="rotate(-10 52 55)">
          <rect x={47} y={51} width={11} height={8} rx={1} className={STEEL} />
          {[
            [49, 53],
            [56, 53],
            [49, 57],
            [56, 57],
          ].map(([cx, cy]) => (
            <circle
              key={`${cx}-${cy}`}
              cx={cx}
              cy={cy}
              r={0.8}
              className={DARK}
            />
          ))}
        </g>
      </>
    ),
    head: (
      <>
        <rect x={41} y={1} width={2.5} height={8} className={DARK} />
        <path
          d="M43.5 2 l4 -1.5"
          strokeWidth={1.6}
          className="stroke-[#1a2028]"
        />
        <path
          d="M15 15 Q15 6 24 6 H40 Q49 6 49 15 L55 30 Q55 44 44 44 H20 Q9 44 9 30 Z"
          className={DARK}
        />
        <path
          d="M17 10 l4 4 l-2 2 l5 4"
          fill="none"
          strokeWidth={1.2}
          className="stroke-[#cbd5e1]"
        />
        <path
          d="M18 19 H46 L50 37 Q50 41 46 41 H18 Q14 41 14 37 Z"
          className={GUNMETAL}
        />
        <rect x={11} y={21.5} width={42} height={5} className={DARK} />
        <circle
          cx={25}
          cy={24}
          r={6}
          strokeWidth={1.5}
          className={`${VOID} stroke-[#64748b]`}
        />
        <circle
          cx={39}
          cy={24}
          r={6}
          strokeWidth={1.5}
          className={`${VOID} stroke-[#64748b]`}
        />
        <Eyes
          x={32}
          y={24}
          gap={14}
          w={7}
          expression={expression}
          accent={accent}
        />
        <Mouth x={32} y={34} w={12} expression={expression} />
        {expression !== "gloat" && expression !== "angry" && (
          <path
            d="M27 37 l1.2 -3 l1.2 3 Z M34.6 37 l1.2 -3 l1.2 3 Z"
            className={PALE}
          />
        )}
        <circle cx={18} cy={38} r={1} className={STEEL} />
        <circle cx={46} cy={38} r={1} className={STEEL} />
        {expression === "defeated" && <Crack d="M33 19 l-3 5 l3 3 l-4 6" />}
      </>
    ),
  };
}

/** Captain Okoro: a pointed hood and a two-tone theatre mask. */
function okoro({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M2 64 L8 50 Q14 45 22 44 H42 Q50 45 56 50 L62 64 Z"
          className={DARK}
        />
        <path
          d="M18 64 L24 47 M46 64 L40 47"
          strokeWidth={1.2}
          className="stroke-[#3b4754]"
        />
        <polygon points="32,49 36,54 32,59 28,54" className={accent.fill} />
        <circle cx={32} cy={54} r={1.4} className={DARK} />
        <g
          fill="none"
          strokeWidth={1.4}
          strokeLinecap="round"
          className="stroke-[#94a3b8]/70"
        >
          <path d="M6 40 q-4 -4 0 -8 q4 -4 0 -8" />
          <path d="M58 44 q4 -4 0 -8 q-4 -4 0 -8" />
        </g>
      </>
    ),
    head: (
      <>
        <path
          d="M37 1 L51 16 L52 38 Q46 46 32 46 Q18 46 12 38 L14 16 Z"
          className={DARK}
        />
        <path
          d="M37 1 L51 16 L52 38"
          fill="none"
          strokeWidth={1.2}
          className={accent.stroke}
        />
        <path d="M19 18 H32 V42 Q19 41 19 34 Z" className="fill-[#94a3b8]" />
        <path d="M32 18 H45 V34 Q45 41 32 42 Z" className={GUNMETAL} />
        <path d="M19 20 L32 23 L45 20 V29 L32 31 L19 29 Z" className={VOID} />
        <Eyes
          x={32}
          y={25.5}
          gap={12}
          w={7}
          expression={expression}
          accent={accent}
        />
        <Mouth
          x={32}
          y={36}
          w={11}
          expression={expression}
          tone={accent.stroke}
        />
        {expression === "defeated" && (
          <Crack d="M26 18 l2 5 l-3 4 l3 6 l-2 5" />
        )}
      </>
    ),
  };
}

/** Major Rook: a crenellated tower helm, one level visor, square pauldrons. */
function rook({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M0 64 V52 Q2 46 12 45 H52 Q62 46 64 52 V64 Z"
          className={DARK}
        />
        <rect x={1} y={44} width={17} height={10} rx={2} className={GUNMETAL} />
        <rect
          x={46}
          y={44}
          width={17}
          height={10}
          rx={2}
          className={GUNMETAL}
        />
        <rect x={1} y={48} width={17} height={2} className={accent.fill} />
        <rect x={46} y={48} width={17} height={2} className={accent.fill} />
        <path
          d="M27 50 H37 V55 Q37 60 32 62 Q27 60 27 55 Z"
          className={accent.fill}
        />
        <path d="M32 51 V60" strokeWidth={1.2} className="stroke-[#1a2028]" />
        <rect x={22} y={40} width={20} height={6} className={GUNMETAL} />
      </>
    ),
    head: (
      <>
        <path
          d="M15 4 H22 V9 H28.5 V4 H35.5 V9 H42 V4 H49 V39 Q49 44 44 44 H20 Q15 44 15 39 Z"
          className={DARK}
        />
        <rect
          x={19}
          y={14}
          width={26}
          height={26}
          rx={2}
          className={GUNMETAL}
        />
        <rect x={15} y={10} width={34} height={1.6} className={accent.fill} />
        <rect x={19} y={20} width={26} height={8} className={VOID} />
        <path
          d="M27 37.5 H37 M28 39.5 H36"
          strokeWidth={0.9}
          className="stroke-[#64748b]"
        />
        <Eyes
          x={32}
          y={24}
          gap={12}
          w={7}
          expression={expression}
          accent={accent}
        />
        <Mouth x={32} y={34} w={10} expression={expression} />
        {[
          [21.5, 16.5],
          [42.5, 16.5],
          [21.5, 37.5],
          [42.5, 37.5],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1} className={STEEL} />
        ))}
        {expression === "defeated" && (
          <Crack d="M38 14 l-2 6 l3 3 l-4 5 l2 6" />
        )}
      </>
    ),
  };
}

/** Colonel Harrow: a swept hunter's helm, a rangefinder scope, claw scars. */
function harrow({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M2 64 V56 Q6 47 18 45 L26 43 H38 L46 45 Q58 47 62 56 V64 Z"
          className={DARK}
        />
        <path
          d="M20 46 Q32 52 44 46 L42 42 Q32 47 22 42 Z"
          className={GUNMETAL}
        />
        <g strokeWidth={1.4} className={`fill-none ${accent.stroke}`}>
          <circle cx={32} cy={56} r={3.5} />
          <path d="M32 50.5 V53 M32 59 V61.5 M26.5 56 H29 M35 56 H37.5" />
        </g>
      </>
    ),
    head: (
      <>
        <path d="M22 9 L17 0" strokeWidth={1.4} className="stroke-[#1a2028]" />
        <path d="M38 8 L57 1 L49 14 Z" className={DARK} />
        <path
          d="M20 8 L42 7 L50 17 L49 34 L41 44 H23 L15 34 L15 17 Z"
          className={DARK}
        />
        <path d="M19 17 H46 V32 L39 40 H25 L19 33 Z" className={GUNMETAL} />
        <rect x={44} y={21.5} width={13} height={5} rx={1} className={DARK} />
        <rect x={55} y={22.5} width={2} height={3} className={accent.fill} />
        <circle
          cx={39}
          cy={24}
          r={6.5}
          strokeWidth={1.5}
          className={`${VOID} ${accent.stroke}`}
        />
        <circle cx={25.5} cy={24} r={4.6} className={VOID} />
        <Eyes
          x={32.25}
          y={24}
          gap={13.5}
          w={6}
          expression={expression}
          accent={accent}
        />
        <path
          d="M19.5 27 l3 7 M22 26.5 l3 7 M24.5 27.5 l2.5 5.5"
          strokeWidth={1}
          strokeLinecap="round"
          className="stroke-[#cbd5e1]"
        />
        <Mouth x={33} y={35} w={9} expression={expression} />
        {expression === "defeated" && <Crack d="M37 18 l3 4 l-2 4 l4 3" />}
      </>
    ),
  };
}

/** General Varga: an officer's cap, a great moustache, medals, a bandolier. */
function varga({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M0 64 V54 Q2 46 14 45 H50 Q62 46 64 54 V64 Z"
          className={DARK}
        />
        <path d="M10 64 L44 45 L51 47 L19 64 Z" className={GUNMETAL} />
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={20 + i * 6.5}
            y={58 - i * 3.6}
            width={2.4}
            height={4}
            transform={`rotate(-30 ${21 + i * 6.5} ${60 - i * 3.6})`}
            className={accent.fill}
          />
        ))}
        <rect
          x={2}
          y={45}
          width={14}
          height={5}
          rx={2}
          className="fill-[#ffc145]"
        />
        <rect
          x={48}
          y={45}
          width={14}
          height={5}
          rx={2}
          className="fill-[#ffc145]"
        />
        <path
          d="M4 50 V54 M7.5 50 V54 M11 50 V54 M14.5 50 V54 M50 50 V54 M53.5 50 V54 M57 50 V54 M60.5 50 V54"
          strokeWidth={1.2}
          className="stroke-[#ffc145]"
        />
        <rect x={45} y={53} width={3} height={4} className="fill-[#ffc145]" />
        <rect x={49} y={53} width={3} height={4} className="fill-[#7dd3fc]" />
      </>
    ),
    head: (
      <>
        <path
          d="M15 20 H49 V34 Q49 45 32 45 Q15 45 15 34 Z"
          className={GUNMETAL}
        />
        <path d="M13 16 Q13 3 32 3 Q51 3 51 16 Z" className={DARK} />
        <rect x={13} y={13} width={38} height={4} className="fill-[#ffc145]" />
        <path d="M9 19 Q32 15 55 19 L53 23 Q32 19 11 23 Z" className={DARK} />
        <polygon
          points="32,5.5 33.2,8.4 36.2,8.6 33.9,10.5 34.6,13.4 32,11.8 29.4,13.4 30.1,10.5 27.8,8.6 30.8,8.4"
          className="fill-[#ffc145]"
        />
        <Eyes
          x={32}
          y={27}
          gap={14}
          w={7}
          expression={expression}
          accent={accent}
        />
        <path
          d="M17 34 Q25 28.5 32 31.5 Q39 28.5 47 34 Q41 38 32 35 Q23 38 17 34 Z"
          className={PALE}
        />
        <Mouth x={32} y={39.5} w={9} expression={expression} />
        {expression === "defeated" && <Crack d="M22 21 l3 4 l-2 3 l3 3" />}
      </>
    ),
  };
}

/** Warlord Kessra: a crowned, horned helm, an ice-pale mask, spiked pauldrons. */
function kessra({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path d="M17 64 L23 45 H41 L47 64 Z" className={GUNMETAL} />
        <path
          d="M0 64 V48 L5 34 L11 43 L23 41 L27 50 L25 64 Z"
          className={DARK}
        />
        <path
          d="M64 64 V48 L59 34 L53 43 L41 41 L37 50 L39 64 Z"
          className={DARK}
        />
        <path
          d="M5 34 L11 43 L23 41 M59 34 L53 43 L41 41"
          fill="none"
          strokeWidth={1.4}
          className="stroke-[#dc2626]"
        />
        <polygon points="32,50 36,55 32,61 28,55" className="fill-[#dc2626]" />
        <polygon
          points="32,53 33.6,55 32,57.5 30.4,55"
          className={accent.fill}
        />
        <path d="M20 47 L24 36 L32 42 L40 36 L44 47 Z" className={DARK} />
      </>
    ),
    head: (
      <>
        <path d="M19 18 L1 1 L26 12 Z" className={DARK} />
        <path d="M45 18 L63 1 L38 12 Z" className={DARK} />
        <path d="M28.5 9 L32 0.5 L35.5 9 Z" className={DARK} />
        <path
          d="M18 14 L32 7 L46 14 L47 33 L39 43 H25 L17 33 Z"
          className={DARK}
        />
        <path d="M22 17 H42 V31 L37 40 H27 L22 31 Z" className={PALE} />
        <path d="M21 20 L32 24 L43 20 V26 L32 30 L21 26 Z" className={VOID} />
        <rect
          x={31.2}
          y={30}
          width={1.6}
          height={10}
          className="fill-[#dc2626]"
        />
        <Eyes
          x={32}
          y={24}
          gap={11}
          w={6.5}
          expression={expression}
          accent={accent}
        />
        <Mouth
          x={32}
          y={35}
          w={7}
          expression={expression}
          tone="stroke-[#1a2028]"
        />
        <path
          d="M18 14 L32 7 L46 14"
          fill="none"
          strokeWidth={1.2}
          className="stroke-[#dc2626]"
        />
        {expression === "defeated" && (
          <Crack d="M27 17 l3 5 l-2 4 l4 5 l-1 6" />
        )}
      </>
    ),
  };
}

/**
 * Marshal Vane (Brass Legion leader, a placeholder for the art pass): a
 * tall plumed helm, brass trim, a monocle and epaulettes.
 */
function vane({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M0 64 V52 Q2 46 14 45 H50 Q62 46 64 52 V64 Z"
          className={DARK}
        />
        <rect
          x={0}
          y={45}
          width={16}
          height={6}
          rx={2}
          className={accent.fill}
        />
        <rect
          x={48}
          y={45}
          width={16}
          height={6}
          rx={2}
          className={accent.fill}
        />
        <rect x={24} y={40} width={16} height={6} className={GUNMETAL} />
        <path d="M32 48 V64" strokeWidth={1.5} className={accent.stroke} />
        <circle cx={27} cy={54} r={1.6} className={accent.fill} />
        <circle cx={27} cy={59} r={1.6} className={accent.fill} />
      </>
    ),
    head: (
      <>
        <path d="M32 0 Q40 2 40 9 Q35 5 32 6 Z" className="fill-[#a32638]" />
        <path
          d="M20 8 H44 L46 40 Q46 44 41 44 H23 Q18 44 18 40 Z"
          className={DARK}
        />
        <rect x={18} y={10} width={28} height={2} className={accent.fill} />
        <rect
          x={21}
          y={16}
          width={22}
          height={24}
          rx={2}
          className={GUNMETAL}
        />
        <rect x={21} y={21} width={22} height={7} className={VOID} />
        <Eyes
          x={32}
          y={24.5}
          gap={11}
          w={6}
          expression={expression}
          accent={accent}
        />
        <circle
          cx={37.5}
          cy={24.5}
          r={4.2}
          strokeWidth={1}
          className={`fill-none ${accent.stroke}`}
        />
        <path d="M41.5 26 L44 36" strokeWidth={0.6} className={accent.stroke} />
        <Mouth x={32} y={35} w={9} expression={expression} />
        {expression === "defeated" && <Crack d="M26 17 l3 5 l-2 4 l3 5" />}
      </>
    ),
  };
}

/**
 * Boss Rattle (Red Rattlers leader, a placeholder): a rust bucket helm
 * with a spiked crest, a jagged grin and a chain.
 */
function rattle({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M0 64 V55 Q3 46 15 44 H49 Q61 46 64 55 V64 Z"
          className={DARK}
        />
        <path
          d="M10 50 Q32 62 54 50"
          strokeWidth={2}
          strokeDasharray="3 2"
          className={`fill-none ${accent.stroke}`}
        />
        <rect x={23} y={38} width={18} height={8} className={GUNMETAL} />
      </>
    ),
    head: (
      <>
        <path
          d="M24 8 L27 0 L30 8 L33 -1 L36 8 L39 1 L41 8 Z"
          className={accent.fill}
        />
        <path
          d="M16 8 H48 L50 38 Q50 44 44 44 H20 Q14 44 14 38 Z"
          className={DARK}
        />
        <rect
          x={18}
          y={13}
          width={28}
          height={27}
          rx={3}
          className={GUNMETAL}
        />
        <path d="M18 22 H46 V27 H18 Z" className={VOID} />
        <Eyes
          x={32}
          y={24.5}
          gap={13}
          w={7}
          expression={expression}
          accent={accent}
        />
        <Mouth x={32} y={35} w={12} expression={expression} />
        <path d="M44 14 l-4 4" strokeWidth={1} className="stroke-[#cbd5e1]" />
        {expression === "defeated" && <Crack d="M24 15 l3 5 l-2 4 l3 4" />}
      </>
    ),
  };
}

/**
 * Wren (the Quiet's leader, a placeholder): a deep soft hood, a narrow
 * visor in the shadow, a scarf over the mouth.
 */
function wren({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M2 64 V57 Q6 48 18 46 H46 Q58 48 62 57 V64 Z"
          className={DARK}
        />
        <path d="M20 46 Q32 54 44 46 V42 H20 Z" className={GUNMETAL} />
        <circle cx={32} cy={56} r={1.4} className={accent.fill} />
      </>
    ),
    head: (
      <>
        <path
          d="M32 2 Q50 4 50 24 L48 44 H16 L14 24 Q14 4 32 2 Z"
          className={DARK}
        />
        <path d="M21 14 Q32 10 43 14 V40 H21 Z" className={VOID} />
        <rect
          x={23}
          y={18}
          width={18}
          height={18}
          rx={4}
          className={GUNMETAL}
        />
        <Eyes
          x={32}
          y={24}
          gap={9}
          w={5}
          expression={expression}
          accent={accent}
        />
        <path d="M22 31 Q32 35 42 31 V40 H22 Z" className="fill-[#475569]" />
        {expression === "defeated" && <Crack d="M27 18 l3 4 l-2 3 l3 3" />}
      </>
    ),
  };
}

/**
 * Director Pell (Overwatch leader, a placeholder): a headset with an
 * antenna, one big camera lens over the right eye.
 */
function pell({ expression, accent }: ArtProps): Drawn {
  return {
    bust: (
      <>
        <path
          d="M0 64 V53 Q2 46 13 45 H51 Q62 46 64 53 V64 Z"
          className={DARK}
        />
        <path d="M24 45 L32 58 L40 45 Z" className={PALE} />
        <path d="M30.5 47 H33.5 L33 58 H31 Z" className={accent.fill} />
        <rect x={22} y={39} width={20} height={6} className={GUNMETAL} />
      </>
    ),
    head: (
      <>
        <path
          d="M17 10 Q17 4 32 4 Q47 4 47 10 V39 Q47 44 42 44 H22 Q17 44 17 39 Z"
          className={DARK}
        />
        <path
          d="M14 10 Q32 -4 50 10"
          strokeWidth={2}
          className="fill-none stroke-[#64748b]"
        />
        <path d="M50 10 V2" strokeWidth={1.2} className="stroke-[#64748b]" />
        <circle cx={50} cy={2} r={1.6} className={accent.fill} />
        <rect
          x={20}
          y={14}
          width={24}
          height={26}
          rx={3}
          className={GUNMETAL}
        />
        <rect x={20} y={20} width={24} height={8} className={VOID} />
        <Eyes
          x={32}
          y={24}
          gap={12}
          w={6}
          expression={expression}
          accent={accent}
        />
        <circle
          cx={38}
          cy={24}
          r={5.5}
          strokeWidth={1.6}
          className={`fill-none ${accent.stroke}`}
        />
        <rect x={12} y={18} width={6} height={12} rx={2} className={GUNMETAL} />
        <Mouth x={32} y={35} w={8} expression={expression} />
        {expression === "defeated" && <Crack d="M35 19 l2 5 l-3 3 l3 4" />}
      </>
    ),
  };
}

const ART: Record<CommanderId, (props: ArtProps) => Drawn> = {
  brix,
  okoro,
  rook,
  harrow,
  varga,
  kessra,
  vane,
  rattle,
  wren,
  pell,
};

interface PortraitProps {
  id: CommanderId;
  expression?: Expression;
  className?: string;
}

/** A commander's bust, facing you, wearing `expression`. */
export default function Portrait({
  id,
  expression = "smug",
  className = "",
}: PortraitProps) {
  const { bust, head } = ART[id]({ expression, accent: ACCENT[id] });
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      data-expression={expression}
      className={`overflow-visible ${className}`}
    >
      {bust}
      <g transform={POSE[expression]}>{head}</g>
      <Overlay expression={expression} />
    </svg>
  );
}
