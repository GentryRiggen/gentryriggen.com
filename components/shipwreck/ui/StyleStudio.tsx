"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import type { StyleFacts } from "@/components/shipwreck/model/styleFacts";
import type { LiveryLook } from "@/lib/shipwreck/ships/types";
import {
  DEFAULT_FUNNEL,
  DEFAULT_MARK,
  DEFAULT_NAME,
  FUNNEL_PATTERNS,
  FUNNEL_PATTERN_LABELS,
  LETTER_FONTS,
  LETTER_FONT_LABELS,
  MARK_MAX,
  MARK_SHAPES,
  MARK_SHAPE_LABELS,
  NAME_MAX,
  PATTERN_BANDS,
  STYLE_COLORS,
  cleanMark,
  cleanName,
  styleCss,
  type FunnelChoice,
  type FunnelPattern,
  type LetterFont,
  type MarkChoice,
  type MarkShape,
  type NameChoice,
  type PatternBands,
  type ShipStyle,
  type StyleColor,
} from "@/lib/shipwreck/style";
import Icon from "./Icon";
import { FOCUS, PANEL } from "./styles";

export type StudioTab = "name" | "funnels";

const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

/** A letter style as SVG text attributes (the colours and faces are data). */
function fontAttrs(face: LetterFont) {
  switch (face) {
    case "bold":
      return {
        fontFamily: '"Arial Black", "Helvetica Neue", Arial, sans-serif',
        fontWeight: 900,
      };
    case "modern":
      return {
        fontFamily: '"Helvetica Neue", Arial, Helvetica, sans-serif',
        fontWeight: 700,
      };
    case "fancy":
      return {
        fontFamily:
          '"Snell Roundhand", "Apple Chancery", "Brush Script MT", "Segoe Script", Georgia, cursive',
        fontWeight: 700,
        fontStyle: "italic",
      };
    default:
      return {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontWeight: 700,
      };
  }
}

/** A round swatch's paint (SVG: the colour is data). */
function Dot({ fill }: { fill: string }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className="absolute inset-0">
      <circle cx={5} cy={5} r={5} fill={fill} />
    </svg>
  );
}

interface StyleStudioProps {
  facts: StyleFacts;
  /** Her paint now: the colours "Hers" stands for in the previews. */
  look: LiveryLook | null;
  style: ShipStyle | null;
  /** Every change, as it happens (the ship changes live). */
  onChange: (style: ShipStyle | null) => void;
  onClose: () => void;
  /** A tab shown (the camera goes to her name or her funnels). */
  onTab?: (tab: StudioTab) => void;
}

/** A heading over a row of choices. */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
      {children}
    </p>
  );
}

interface SwatchesProps {
  label: string;
  value: StyleColor | "hers" | null;
  onPick: (c: StyleColor | "hers") => void;
  /** A "Hers" swatch first (her real colour, drawn as `hers`). */
  hers?: number;
  testId: string;
}

/** A row of round colour buttons (44 px targets). */
function Swatches({ label, value, onPick, hers, testId }: SwatchesProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <div
        role="group"
        aria-label={label}
        data-testid={testId}
        className="flex flex-wrap gap-1.5"
      >
        {hers !== undefined && (
          <button
            type="button"
            aria-label={`${label}: hers`}
            aria-pressed={value === "hers"}
            data-color="hers"
            onClick={() => onPick("hers")}
            className={`relative grid size-11 touch-manipulation place-items-center overflow-hidden rounded-full border-2 active:scale-90 ${FOCUS} ${
              value === "hers"
                ? "border-white ring-2 ring-sky-400"
                : "border-white/25"
            }`}
          >
            <Dot fill={hex(hers)} />
            <Icon
              name="anchor"
              className="relative size-5 text-white drop-shadow"
            />
          </button>
        )}
        {STYLE_COLORS.map((c) => {
          const on = value === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-label={`${label}: ${c.label}`}
              aria-pressed={on}
              data-color={c.id}
              onClick={() => onPick(c.id)}
              className={`relative size-11 touch-manipulation overflow-hidden rounded-full border-2 active:scale-90 ${FOCUS} ${
                on
                  ? "scale-110 border-white ring-2 ring-sky-400"
                  : "border-white/25"
              }`}
            >
              <Dot fill={styleCss(c.id)} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A badge's outline in a 100 × 100 box (the funnel's letters sit on it). */
function badgePath(shape: MarkShape): string | null {
  switch (shape) {
    case "circle":
      return "M50 4a46 46 0 1 0 0.01 0z";
    case "star":
      return "M50 2l12.5 34h35.5l-28.5 21 11 35L50 70.5 19.5 92l11-35L2 36h35.5z";
    case "diamond":
      return "M50 4l38 46-38 46-38-46z";
    case "heart":
      return "M50 95C16 72 2 52 8 32 13 14 38 9 50 27 62 9 87 14 92 32c6 20-8 40-42 63z";
    default:
      return null;
  }
}

/** A funnel's badge and letters, drawn in a `size`-wide box at (x, y). */
function MarkArt({
  mark,
  x,
  y,
  size,
}: {
  mark: MarkChoice;
  x: number;
  y: number;
  size: number;
}) {
  const path = badgePath(mark.shape);
  const n = Array.from(mark.text).length;
  const k = size / 100;
  const fontPx =
    (mark.shape === "none" ? [0, 78, 50, 34][n] : [0, 50, 37, 26][n]) ?? 30;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      {path && <path d={path} fill={styleCss(mark.badge)} />}
      {mark.text && (
        <text
          x={50}
          y={mark.shape === "heart" || mark.shape === "star" ? 56 : 52}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily='"Arial Black", "Helvetica Neue", Arial, sans-serif'
          fontWeight={900}
          fontSize={fontPx}
          fill={styleCss(mark.color)}
        >
          {mark.text}
        </text>
      )}
    </g>
  );
}

interface FunnelArtProps {
  funnel: FunnelChoice;
  /** Her own funnel's colours, for "hers". */
  look: LiveryLook | null;
  /** Draw the letters too. */
  withMark?: boolean;
  className?: string;
}

/**
 * A funnel as the 3D one will look: a raked tube, its colour, the
 * pattern's top and stripes, the letters on its side.
 */
export function FunnelArt({
  funnel,
  look,
  withMark = true,
  className,
}: FunnelArtProps) {
  const hers = funnel.pattern === "hers";
  const body = hers ? hex(look?.funnel ?? 0xc9a25d) : styleCss(funnel.body);
  const trim = hers ? hex(look?.top ?? 0x16171a) : styleCss(funnel.trim);
  const bands: PatternBands =
    funnel.pattern === "hers"
      ? { top: 0.84, stripes: [], mark: 0.45 }
      : PATTERN_BANDS[funnel.pattern];
  // The funnel: 60 wide, 100 tall, leaning aft (to the left) by 12.
  const H = 100;
  const at = (f: number) => H - f * H + 8;
  const band = (from: number, to: number, fill: string, key: string) => {
    const y0 = at(to);
    const y1 = at(from);
    const lean = (y: number) => ((y - 8) / H) * 12;
    return (
      <path
        key={key}
        d={`M${20 - 12 + lean(y0)} ${y0}h60L${80 - 12 + lean(y1)} ${y1}h-60z`}
        fill={fill}
      />
    );
  };
  const mark = funnel.mark;
  const markY = at(bands.mark);
  return (
    <svg viewBox="0 0 100 116" aria-hidden="true" className={className}>
      {band(0, 1, body, "body")}
      {bands.top < 1 && band(bands.top, 1, trim, "top")}
      {bands.stripes.map(([a, b], i) => band(a, b, trim, `s${i}`))}
      <ellipse cx={38} cy={8} rx={30} ry={4} fill="#0b0b0b" />
      <ellipse
        cx={38}
        cy={8}
        rx={30}
        ry={4}
        fill="none"
        stroke={trim}
        strokeWidth={2}
      />
      {/* A highlight down her round side. */}
      <path
        d="M58 8l8 100"
        stroke="#fff"
        strokeOpacity={0.16}
        strokeWidth={7}
      />
      {withMark && mark && (mark.text || mark.shape !== "none") && (
        <MarkArt
          mark={mark}
          x={50 - 17 - ((markY - 8) / H) * 12 + 1}
          y={markY - 17}
          size={34}
        />
      )}
    </svg>
  );
}

function NameTab({
  facts,
  look,
  name,
  set,
}: {
  facts: StyleFacts;
  look: LiveryLook | null;
  name: NameChoice;
  set: (n: NameChoice) => void;
}) {
  const inputId = useId();
  const shown = name.text || facts.name;
  const face: LetterFont =
    name.font !== "hers"
      ? name.font
      : facts.letters.face === "heavy"
        ? "bold"
        : facts.letters.face === "sans"
          ? "modern"
          : "classic";
  // Her own letters: at BIG size the ones that read on her topsides.
  const hers = name.big ? facts.letters.big : facts.letters.color;
  const color = name.color === "hers" ? hex(hers) : styleCss(name.color);
  // What the name sits on: her topsides, or at her real size the strake
  // her name is painted on (the Andrea Doria's white one).
  const onStrake = facts.ground.real !== facts.ground.big;
  const ground =
    !name.big && onStrake
      ? facts.ground.real
      : (look?.hull ?? facts.ground.big);
  return (
    <div className="flex flex-col gap-4">
      {/* Her name on a strip of her hull, as it will look. */}
      <svg
        viewBox="0 0 320 80"
        role="img"
        aria-label={`Her name: ${shown}`}
        data-testid="shipwreck-studio-name-preview"
        className="h-20 w-full overflow-hidden rounded-xl border border-white/10"
      >
        <rect width={320} height={80} fill={hex(ground)} />
        <text
          x={160}
          y={42}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={34}
          textLength={Array.from(shown).length > 12 ? 300 : undefined}
          lengthAdjust="spacingAndGlyphs"
          fill={color}
          {...fontAttrs(face)}
        >
          {shown}
        </text>
      </svg>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId}>
          <Label>Her name</Label>
        </label>
        <div className="relative">
          <input
            id={inputId}
            data-testid="shipwreck-studio-name"
            type="text"
            value={name.text}
            placeholder={facts.name}
            maxLength={NAME_MAX}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="done"
            onChange={(e) => set({ ...name, text: cleanName(e.target.value) })}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            className={`h-14 w-full rounded-xl border-2 border-white/20 bg-slate-900/90 pl-4 pr-14 text-2xl font-bold tracking-wide text-white placeholder:text-slate-500 ${FOCUS}`}
          />
          {name.text && (
            <button
              type="button"
              aria-label="Clear her name"
              data-testid="shipwreck-studio-name-clear"
              onClick={() => set({ ...name, text: "" })}
              className={`absolute right-1.5 top-1.5 grid size-11 touch-manipulation place-items-center rounded-full text-slate-300 active:scale-90 ${FOCUS}`}
            >
              <Icon name="close" className="size-5" />
            </button>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label>Letters</Label>
        <div
          role="group"
          aria-label="Letters"
          data-testid="shipwreck-studio-fonts"
          className="grid grid-cols-5 gap-1.5"
        >
          {LETTER_FONTS.map((f) => {
            const on = name.font === f;
            const shownFace: LetterFont =
              f === "hers"
                ? facts.letters.face === "heavy"
                  ? "bold"
                  : facts.letters.face === "sans"
                    ? "modern"
                    : "classic"
                : f;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={on}
                aria-label={`Letters: ${LETTER_FONT_LABELS[f]}`}
                data-font={f}
                onClick={() => set({ ...name, font: f })}
                className={`flex h-16 touch-manipulation flex-col items-center justify-center rounded-xl border-2 active:scale-95 ${FOCUS} ${
                  on
                    ? "border-sky-300 bg-sky-800/70"
                    : "border-white/10 bg-sky-950/60"
                }`}
              >
                <svg
                  viewBox="0 0 40 24"
                  aria-hidden="true"
                  className="h-6 w-10"
                >
                  <text
                    x={20}
                    y={13}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={20}
                    fill="#fff"
                    {...fontAttrs(shownFace)}
                  >
                    Aa
                  </text>
                </svg>
                <span className="text-[0.7rem] font-semibold text-slate-300">
                  {LETTER_FONT_LABELS[f]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <Swatches
        label="Letter colour"
        testId="shipwreck-studio-name-colors"
        value={name.color}
        hers={hers}
        onPick={(c) => set({ ...name, color: c })}
      />
      {facts.canBeBig && (
        <div className="flex flex-col gap-1.5">
          <Label>Size</Label>
          <div
            role="group"
            aria-label="Size"
            data-testid="shipwreck-studio-size"
            className="grid grid-cols-2 gap-2"
          >
            {([false, true] as const).map((big) => (
              <button
                key={String(big)}
                type="button"
                aria-pressed={name.big === big}
                data-big={big}
                onClick={() => set({ ...name, big })}
                className={`h-14 touch-manipulation rounded-xl border-2 font-bold text-white active:scale-95 ${FOCUS} ${
                  name.big === big
                    ? "border-sky-300 bg-sky-800/70"
                    : "border-white/10 bg-sky-950/60"
                } ${big ? "text-2xl tracking-wider" : "text-base"}`}
              >
                {big ? "BIG" : "Real size"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FunnelsTab({
  look,
  funnel,
  set,
  round,
}: {
  look: LiveryLook | null;
  funnel: FunnelChoice;
  set: (f: FunnelChoice) => void;
  /** Round funnels (patterns and letters); else colours only (a whale tail). */
  round: boolean;
}) {
  const inputId = useId();
  const mark = funnel.mark ?? DEFAULT_MARK;
  const setMark = (m: MarkChoice) => set({ ...funnel, mark: m });
  /** A colour tapped while she is in her own pattern: a pattern to show it. */
  const colourPattern = (p: FunnelPattern): FunnelPattern =>
    p === "hers" ? "top" : p;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div
          data-testid="shipwreck-studio-funnel-preview"
          className="grid h-36 w-32 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-b from-sky-300/30 to-sky-900/40"
        >
          <FunnelArt funnel={funnel} look={look} className="h-32 w-28" />
        </div>
        <p className="text-sm text-slate-300">
          {round
            ? "Pick a pattern and colours, then put letters on her funnels."
            : "Pick her funnel's colours."}
        </p>
      </div>
      {round && (
        <div className="flex flex-col gap-1.5">
          <Label>Pattern</Label>
          <div
            role="group"
            aria-label="Pattern"
            data-testid="shipwreck-studio-patterns"
            className="grid grid-cols-4 gap-1.5"
          >
            {FUNNEL_PATTERNS.map((p) => {
              const on = funnel.pattern === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Pattern: ${FUNNEL_PATTERN_LABELS[p]}`}
                  data-pattern={p}
                  onClick={() => set({ ...funnel, pattern: p })}
                  className={`flex h-20 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border-2 active:scale-95 ${FOCUS} ${
                    on
                      ? "border-sky-300 bg-sky-800/70"
                      : "border-white/10 bg-sky-950/60"
                  }`}
                >
                  <FunnelArt
                    funnel={{ ...funnel, pattern: p }}
                    look={look}
                    withMark={false}
                    className="h-11 w-10"
                  />
                  <span className="text-[0.65rem] font-semibold leading-tight text-slate-300">
                    {FUNNEL_PATTERN_LABELS[p]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <Swatches
        label="Funnel colour"
        testId="shipwreck-studio-body-colors"
        value={funnel.pattern === "hers" ? null : funnel.body}
        onPick={(c) =>
          c !== "hers" &&
          set({ ...funnel, body: c, pattern: colourPattern(funnel.pattern) })
        }
      />
      <Swatches
        label="Top and stripe colour"
        testId="shipwreck-studio-trim-colors"
        value={funnel.pattern === "hers" ? null : funnel.trim}
        onPick={(c) =>
          c !== "hers" &&
          set({ ...funnel, trim: c, pattern: colourPattern(funnel.pattern) })
        }
      />
      {round && (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={inputId}>
              <Label>Letters on the funnels</Label>
            </label>
            <input
              id={inputId}
              data-testid="shipwreck-studio-mark"
              type="text"
              value={mark.text}
              placeholder="ABC"
              maxLength={MARK_MAX}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="done"
              onChange={(e) =>
                setMark({ ...mark, text: cleanMark(e.target.value) })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
              className={`h-14 w-32 rounded-xl border-2 border-white/20 bg-slate-900/90 px-4 text-center text-2xl font-black tracking-widest text-white placeholder:text-slate-600 ${FOCUS}`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Badge</Label>
            <div
              role="group"
              aria-label="Badge"
              data-testid="shipwreck-studio-badges"
              className="flex flex-wrap gap-1.5"
            >
              {MARK_SHAPES.map((sh) => {
                const on =
                  (funnel.mark?.shape ?? "none") === sh && !!funnel.mark;
                const path = badgePath(sh);
                return (
                  <button
                    key={sh}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Badge: ${MARK_SHAPE_LABELS[sh]}`}
                    data-shape={sh}
                    onClick={() => setMark({ ...mark, shape: sh })}
                    className={`grid size-14 touch-manipulation place-items-center rounded-xl border-2 active:scale-95 ${FOCUS} ${
                      on
                        ? "border-sky-300 bg-sky-800/70"
                        : "border-white/10 bg-sky-950/60"
                    }`}
                  >
                    {path ? (
                      <svg viewBox="0 0 100 100" className="size-8" aria-hidden>
                        <path d={path} fill={styleCss(mark.badge)} />
                      </svg>
                    ) : (
                      <Icon name="close" className="size-6 text-slate-300" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <Swatches
            label="Letter colour"
            testId="shipwreck-studio-mark-colors"
            value={mark.color}
            onPick={(c) => c !== "hers" && setMark({ ...mark, color: c })}
          />
          {mark.shape !== "none" && (
            <Swatches
              label="Badge colour"
              testId="shipwreck-studio-badge-colors"
              value={mark.badge}
              onPick={(c) => c !== "hers" && setMark({ ...mark, badge: c })}
            />
          )}
        </>
      )}
    </div>
  );
}

/**
 * "Make her yours" (1.45): her name (any words, a letter style, a colour,
 * real size or BIG) and her funnels (a pattern, two colours, letters on a
 * badge), every tap on the ship at once. A panel at the side on a wide
 * screen, a sheet from the bottom on a phone; "Back to real" puts her own
 * back. Rendered into the page's body (the HUD's blurred rail would hold a
 * fixed panel inside it).
 */
export default function StyleStudio({
  facts,
  look,
  style,
  onChange,
  onClose,
  onTab,
}: StyleStudioProps) {
  const hasFunnels = facts.funnels > 0;
  const [tab, setTab] = useState<StudioTab>("name");
  const name = style?.name ?? DEFAULT_NAME;
  const funnel = style?.funnel ?? DEFAULT_FUNNEL;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    onTab?.(tab);
    // Only when the tab changes (and once on opening).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  const tabButton = (
    t: StudioTab,
    label: string,
    icon: "letters" | "funnel"
  ) => (
    <button
      key={t}
      type="button"
      role="tab"
      aria-selected={tab === t}
      data-testid={`shipwreck-studio-tab-${t}`}
      onClick={() => setTab(t)}
      className={`flex h-12 flex-1 touch-manipulation items-center justify-center gap-2 rounded-full text-base font-bold active:scale-95 ${FOCUS} ${
        tab === t ? "bg-sky-500 text-white shadow" : "text-slate-300"
      }`}
    >
      <Icon name={icon} className="size-6" />
      {label}
    </button>
  );

  const panel = (
    <div
      role="dialog"
      aria-label="Make her yours"
      data-testid="shipwreck-studio"
      className={`${PANEL} pointer-events-auto fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-50 flex max-h-[62vh] flex-col overflow-hidden sm:inset-x-auto sm:bottom-auto sm:right-[max(1rem,env(safe-area-inset-right))] sm:top-[max(1rem,env(safe-area-inset-top))] sm:max-h-[calc(100vh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] sm:w-[23rem]`}
    >
      <div className="flex items-center gap-2 border-b border-white/10 p-3">
        <Icon name="pencil" className="size-7 text-amber-300" />
        <h2 className="flex-1 text-xl font-bold text-white">Make her yours</h2>
        <button
          type="button"
          data-testid="shipwreck-studio-done"
          onClick={onClose}
          className={`h-11 touch-manipulation rounded-full bg-sky-500 px-5 text-base font-bold text-white active:scale-95 ${FOCUS}`}
        >
          Done
        </button>
      </div>
      {hasFunnels && (
        <div
          role="tablist"
          className="mx-3 mt-3 flex gap-1 rounded-full border border-white/10 bg-slate-900/80 p-1"
        >
          {tabButton("name", "Name", "letters")}
          {tabButton("funnels", "Funnels", "funnel")}
        </div>
      )}
      <div className="flex-1 overflow-y-auto overscroll-contain p-3">
        {tab === "name" || !hasFunnels ? (
          <NameTab
            facts={facts}
            look={look}
            name={name}
            set={(n) => onChange({ ...style, name: n })}
          />
        ) : (
          <FunnelsTab
            look={look}
            funnel={funnel}
            round={facts.roundFunnels > 0}
            set={(f) => onChange({ ...style, funnel: f })}
          />
        )}
        <button
          type="button"
          data-testid="shipwreck-studio-reset"
          disabled={!style}
          onClick={() => onChange(null)}
          className={`mt-5 flex h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-full border border-white/20 text-base font-semibold text-slate-200 active:scale-95 disabled:opacity-40 ${FOCUS}`}
        >
          <Icon name="undo" className="size-5" />
          Back to real
        </button>
      </div>
    </div>
  );
  if (!mounted) return null;
  return createPortal(panel, document.body);
}
