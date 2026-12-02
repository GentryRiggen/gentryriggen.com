import { seeded } from "@/lib/flamelings/comet";

/**
 * The pictures in Comet Home. Decoration only (hidden from assistive tech);
 * the game moves their outer boxes with transforms each frame, and the
 * `.fl-cmt-*` rules in globals.css give them their little idle motions.
 */

/** The spark (and, once the moon boops it, the comet): a tiny face of light. */
export function SparkArt() {
  return (
    <div className="fl-cmt-spark absolute -left-10 -top-10 size-20">
      <div className="fl-cmt-tail absolute bottom-1/2 left-1/2 h-[480%] w-[58%] -translate-x-1/2 bg-[linear-gradient(0deg,rgba(255,250,225,.95)_0%,rgba(255,196,92,.7)_22%,rgba(255,120,80,.25)_60%,rgba(255,120,80,0)_100%)] opacity-0 [clip-path:polygon(46%_0,54%_0,100%_100%,0_100%)]" />
      <div className="fl-cmt-tail absolute bottom-1/2 left-1/2 h-[300%] w-[34%] -translate-x-1/2 bg-[linear-gradient(0deg,rgba(255,255,255,.95)_0%,rgba(255,240,190,.6)_40%,rgba(255,240,190,0)_100%)] opacity-0 [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]" />
      <div className="fl-cmt-halo absolute -inset-[70%] rounded-full bg-[radial-gradient(circle,rgba(255,214,130,.6)_0%,rgba(255,150,60,.18)_40%,rgba(255,150,60,0)_68%)]" />
      <div className="fl-cmt-core absolute inset-[20%] rounded-full bg-[radial-gradient(circle_at_42%_36%,#fffdf0_0%,#ffe08a_40%,#ff9a3d_78%,#ff6b3d_100%)] shadow-[0_0_22px_8px_rgba(255,190,90,.75)]">
        <span className="absolute left-[30%] top-[40%] size-[13%] rounded-full bg-[#3a2340]" />
        <span className="absolute right-[30%] top-[40%] size-[13%] rounded-full bg-[#3a2340]" />
        <span className="absolute left-[26%] top-[60%] h-[8%] w-[14%] rounded-full bg-[#ff8fa3]/70" />
        <span className="absolute right-[26%] top-[60%] h-[8%] w-[14%] rounded-full bg-[#ff8fa3]/70" />
      </div>
    </div>
  );
}

/** A trail dot behind the spark. */
export function TrailDot() {
  return (
    <div className="absolute -left-3 -top-3 size-6 rounded-full bg-[radial-gradient(circle,#fff3c4_0%,#ffb347_45%,rgba(255,120,60,0)_72%)]" />
  );
}

/** A star to collect. */
export function StarArt() {
  return (
    <div className="fl-cmt-star absolute -left-8 -top-8 size-16">
      <div className="absolute -inset-[40%] rounded-full bg-[radial-gradient(circle,rgba(255,236,150,.55)_0%,rgba(255,236,150,0)_62%)]" />
      <svg viewBox="-12 -12 24 24" className="absolute inset-0 size-full">
        <path
          d="M0 -10 L2.9 -3.6 L9.5 -3.1 L4.5 1.4 L5.9 8.1 L0 4.6 L-5.9 8.1 L-4.5 1.4 L-9.5 -3.1 L-2.9 -3.6 Z"
          fill="#ffe27a"
          stroke="#fff6c8"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="-2.2" cy="-0.6" r="0.9" fill="#7a4a10" />
        <circle cx="2.2" cy="-0.6" r="0.9" fill="#7a4a10" />
        <path
          d="M-1.6 1.8 Q0 3.2 1.6 1.8"
          fill="none"
          stroke="#7a4a10"
          strokeWidth="0.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/** A friendly puffy cloud that bounces the spark up. */
export function PuffCloud() {
  return (
    <div className="absolute -left-[90px] -top-[52px] h-[104px] w-[180px]">
      <svg viewBox="0 0 180 104" className="fl-cmt-cloud size-full">
        <g fill="#e9e2ff">
          <ellipse cx="90" cy="74" rx="78" ry="26" />
        </g>
        <g fill="#ffffff">
          <circle cx="52" cy="62" r="30" />
          <circle cx="88" cy="46" r="38" />
          <circle cx="128" cy="60" r="30" />
          <ellipse cx="90" cy="70" rx="74" ry="24" />
        </g>
        <ellipse cx="78" cy="30" rx="16" ry="8" fill="#fff" opacity="0.9" />
        <path
          d="M70 62 q6 -7 12 0 M98 62 q6 -7 12 0"
          fill="none"
          stroke="#5b4a7a"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M82 72 q8 8 16 0"
          fill="none"
          stroke="#5b4a7a"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse cx="62" cy="72" rx="7" ry="4" fill="#ffb3c6" />
        <ellipse cx="118" cy="72" rx="7" ry="4" fill="#ffb3c6" />
      </svg>
    </div>
  );
}

/** A sleepy rain cloud: it only makes the spark a little smaller. */
export function RainCloud() {
  return (
    <div className="fl-cmt-raincloud absolute -left-[80px] -top-[48px] h-[96px] w-[160px]">
      <span className="fl-cmt-drop absolute left-[30%] top-[78%] h-4 w-1.5 rounded-full bg-[#9fd0ff]" />
      <span className="fl-cmt-drop absolute left-[48%] top-[80%] h-4 w-1.5 rounded-full bg-[#9fd0ff]" />
      <span className="fl-cmt-drop absolute left-[66%] top-[78%] h-4 w-1.5 rounded-full bg-[#9fd0ff]" />
      <svg viewBox="0 0 160 96" className="absolute inset-0 size-full">
        <g fill="#6f7aa6">
          <circle cx="48" cy="52" r="26" />
          <circle cx="82" cy="40" r="32" />
          <circle cx="116" cy="54" r="24" />
          <ellipse cx="80" cy="60" rx="66" ry="20" />
        </g>
        <ellipse cx="70" cy="26" rx="14" ry="6" fill="#98a2cc" />
        <path
          d="M64 54 h10 M88 54 h10"
          stroke="#2b2850"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse cx="81" cy="65" rx="4" ry="3.4" fill="#2b2850" />
      </svg>
    </div>
  );
}

/** A firefly in the sky (it joins the trail when the spark reaches it). */
export function FireflyArt() {
  return (
    <div className="fl-cmt-fly absolute -left-2 -top-2 size-4 rounded-full bg-lime-200 shadow-[0_0_16px_7px_rgba(226,255,122,.8)]" />
  );
}

export type MoonMood = "sleep" | "awake" | "boop";

/** The sleepy moon at the top of the sky, in a nightcap. */
export function MoonArt({ mood }: { mood: MoonMood }) {
  const asleep = mood === "sleep";
  return (
    <div
      className="absolute -left-[130px] -top-[130px] size-[260px]"
      data-mood={mood}
    >
      <div className="fl-cmt-moonglow absolute -inset-[30%] rounded-full bg-[radial-gradient(circle,rgba(255,240,200,.45)_0%,rgba(255,230,170,.12)_45%,rgba(255,230,170,0)_70%)]" />
      <div
        className={`absolute inset-0 ${mood === "boop" ? "fl-cmt-boop" : "fl-cmt-moonbob"}`}
      >
        <svg viewBox="-130 -130 260 260" className="size-full overflow-visible">
          <defs>
            <radialGradient id="fl-cmt-moon" cx="0.4" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#fffbe9" />
              <stop offset="0.7" stopColor="#ffe9b0" />
              <stop offset="1" stopColor="#f5cf86" />
            </radialGradient>
          </defs>
          <circle r="96" fill="url(#fl-cmt-moon)" />
          <circle cx="-48" cy="-40" r="13" fill="#f0d394" opacity="0.7" />
          <circle cx="50" cy="-52" r="8" fill="#f0d394" opacity="0.7" />
          <circle cx="58" cy="40" r="11" fill="#f0d394" opacity="0.6" />
          {/* The nightcap. */}
          <path
            d="M-70 -62 Q-10 -150 78 -118 Q40 -100 52 -70 Q-10 -92 -70 -62 Z"
            fill="#7c6cf0"
          />
          <path
            d="M-74 -60 Q-6 -96 58 -66"
            fill="none"
            stroke="#fff6e6"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="84" cy="-118" r="13" fill="#fff6e6" />
          {asleep ? (
            <path
              d="M-46 6 q14 12 28 0 M18 6 q14 12 28 0"
              fill="none"
              stroke="#6b4a2a"
              strokeWidth="6"
              strokeLinecap="round"
            />
          ) : mood === "boop" ? (
            <path
              d="M-46 10 q14 -14 28 0 M18 10 q14 -14 28 0"
              fill="none"
              stroke="#6b4a2a"
              strokeWidth="6"
              strokeLinecap="round"
            />
          ) : (
            <g>
              <ellipse cx="-32" cy="4" rx="9" ry="12" fill="#4a2f1f" />
              <ellipse cx="32" cy="4" rx="9" ry="12" fill="#4a2f1f" />
              <circle cx="-29" cy="-1" r="3.4" fill="#fff" />
              <circle cx="35" cy="-1" r="3.4" fill="#fff" />
            </g>
          )}
          <ellipse
            cx="-56"
            cy="32"
            rx="14"
            ry="8"
            fill="#ffab9e"
            opacity="0.7"
          />
          <ellipse
            cx="56"
            cy="32"
            rx="14"
            ry="8"
            fill="#ffab9e"
            opacity="0.7"
          />
          {asleep ? (
            <path
              d="M-10 40 q10 6 20 0"
              fill="none"
              stroke="#6b4a2a"
              strokeWidth="5"
              strokeLinecap="round"
            />
          ) : (
            <path d="M-24 32 Q0 64 24 32 Z" fill="#8a3b2a" />
          )}
        </svg>
      </div>
      {asleep && (
        <div className="absolute right-[2%] top-[4%] font-[family-name:var(--font-fl-display)] text-3xl font-bold text-[#fff6e6]">
          <span className="fl-cmt-zzz absolute">z</span>
          <span className="fl-cmt-zzz absolute left-4 -top-4 text-2xl">z</span>
          <span className="fl-cmt-zzz absolute left-8 -top-8 text-xl">z</span>
        </div>
      )}
    </div>
  );
}

/** A field of tiny stars for the parallax layers: two copies stacked, so it wraps. */
function starField(seed: number, count: number) {
  const random = seeded(seed);
  return Array.from({ length: count }, () => ({
    x: random() * 100,
    y: random() * 50,
    r: 0.6 + random() * 1.3,
    o: 0.35 + random() * 0.6,
  }));
}
const FAR_STARS = starField(11, 46);
const NEAR_STARS = starField(23, 22);

export function StarField({ near = false }: { near?: boolean }) {
  const stars = near ? NEAR_STARS : FAR_STARS;
  return (
    <svg className="absolute inset-0 size-full" aria-hidden="true">
      {[0, 50].map((shift) =>
        stars.map((s, i) => (
          <circle
            key={`${shift}-${i}`}
            cx={`${s.x}%`}
            cy={`${s.y + shift}%`}
            r={near ? s.r * 1.6 : s.r}
            fill={near ? "#fff3d6" : "#ffffff"}
            opacity={s.o}
          />
        ))
      )}
    </svg>
  );
}

/** Where the finale's fireworks burst, and in which colours. */
const FIREWORK_SPOTS = [
  "left-[24%] top-[26%]",
  "left-[76%] top-[22%]",
  "left-[50%] top-[13%]",
  "left-[12%] top-[44%]",
  "left-[88%] top-[40%]",
  "left-[36%] top-[36%]",
  "left-[64%] top-[33%]",
  "left-[50%] top-[46%]",
];
const FIREWORK_COLOURS = [
  "bg-[#ffd166]",
  "bg-[#ff8fb1]",
  "bg-[#7cc4ff]",
  "bg-[#b69cff]",
  "bg-[#6fd3a8]",
  "bg-[#ff8a3d]",
  "bg-[#fff3c4]",
  "bg-[#ff6b8a]",
];
const RAY_TURNS = [
  "rotate-0",
  "rotate-[30deg]",
  "rotate-[60deg]",
  "rotate-90",
  "rotate-[120deg]",
  "rotate-[150deg]",
  "rotate-180",
  "rotate-[210deg]",
  "rotate-[240deg]",
  "rotate-[270deg]",
  "rotate-[300deg]",
  "rotate-[330deg]",
];

/** The finale's fireworks: `count` bursts of twelve rays, one after another. */
export function Fireworks({ count }: { count: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      data-testid="comet-fireworks"
    >
      {FIREWORK_SPOTS.slice(0, count).map((spot, b) => (
        <div
          key={spot}
          className={`fl-cmt-fw absolute size-0 scale-100 sm:scale-125 ${spot}`}
        >
          <span className="fl-cmt-fw-core absolute -left-5 -top-5 size-10 rounded-full bg-[#fffbe8] shadow-[0_0_28px_14px_rgba(255,240,200,.75)]" />
          {RAY_TURNS.map((turn) => (
            <span key={turn} className={`absolute left-0 top-0 size-0 ${turn}`}>
              <span className="fl-cmt-ray absolute -top-1.5 left-2 flex h-3 w-14 items-center justify-end">
                <span
                  className={`h-1.5 flex-1 rounded-full opacity-60 ${FIREWORK_COLOURS[b]}`}
                />
                <span
                  className={`size-3 shrink-0 rounded-full ${FIREWORK_COLOURS[b]}`}
                />
              </span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
