"use client";

import { useEffect, useState } from "react";
import { liveryHelp, type Help } from "@/lib/shipwreck/help";
import {
  carPaintFrom,
  carPaintId,
  carPaintOf,
  type CarPaint,
} from "@/lib/shipwreck/ships/carPaints";
import {
  funLiveries,
  liveryOfSpec,
  realLiveries,
  resolveLivery,
  type Livery,
  type LiveryLook,
  type ShipSpec,
} from "@/lib/shipwreck/ships/types";
import { COLORS, COLOR_IDS, type ColorId } from "@/lib/tides-out/colors";
import { styleFactsOf } from "@/components/shipwreck/model/styleFacts";
import type { ShipStyle } from "@/lib/shipwreck/style";
import RoundFace from "./RoundFace";
import Icon from "./Icon";
import StyleStudio, { type StudioTab } from "./StyleStudio";
import { FOCUS, PANEL, ROUND, ROUND_ON } from "./styles";

/** How long the words under a tap stay up (ms). */
export const LIVERY_HELP_MS = 4500;

const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;

interface LiveryButtonProps {
  spec: ShipSpec;
  /** Her livery now (null: her default). */
  livery: string | null;
  /** A paint tapped: paint her in `id`. */
  onChange: (id: string) => void;
  /** Where the tray opens: beside the button (the HUD's rail) or above it. */
  bubble?: "left" | "above";
  /**
   * Her own style (1.45, "Make her yours") and what changes it: with
   * `onStyle` the tray has a "Name & funnels" button that opens the
   * studio (a ship with one paint opens it straight from the brush).
   */
  style?: ShipStyle | null;
  onStyle?: (style: ShipStyle | null) => void;
  /** The studio shows her name or her funnels (the camera can go there). */
  onStudioTab?: (tab: StudioTab | null) => void;
  /** Whether the studio was ever opened (else a "New!" on the brush). */
  styledSeen?: boolean;
  onStyledSeen?: () => void;
  /** The word under its picture (then no little ship in the corner). */
  word?: string;
  /** The start screen's: a pill with these words, not a round button. */
  pill?: string;
  /** Her paints or the studio opened or closed. */
  onOpen?: (isOpen: boolean) => void;
}

/**
 * A little ship in a paint (SVG fills: the colours are data): her hull,
 * white houses, a funnel with its top. A hospital ship's band, a dazzle's
 * stripes.
 */
export function PaintChip({
  look,
  className,
}: {
  look: LiveryLook;
  className?: string;
}) {
  const hull = hex(look.hull);
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true" className={className}>
      <rect
        data-funnel={hex(look.funnel)}
        x={19}
        y={3}
        width={8}
        height={12}
        fill={hex(look.funnel)}
      />
      <rect x={19} y={3} width={8} height={3} fill={hex(look.top)} />
      <rect x={9} y={13} width={30} height={5} fill="#e8e4d8" />
      <path
        data-hull={hull}
        d="M2 18h44l-5 9H7z"
        fill={hull}
        stroke="#f8fafc"
        strokeOpacity={0.35}
        strokeWidth={0.8}
      />
      {look.band !== undefined && (
        <rect x={4} y={20} width={40} height={2.5} fill={hex(look.band)} />
      )}
      {look.dazzle && (
        <path
          d="M8 18l6 9M18 18l-4 9M24 18l7 9M34 18l-5 9M40 18l3 6"
          stroke="#e6e7e3"
          strokeWidth={2.2}
        />
      )}
    </svg>
  );
}

/** A round of one of the garage's colours. */
function Dot({ color, className }: { color: ColorId; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={className}>
      <circle
        data-color={color}
        cx={10}
        cy={10}
        r={9}
        fill={hex(COLORS[color].hex)}
        stroke="#f8fafc"
        strokeOpacity={0.5}
        strokeWidth={1}
      />
    </svg>
  );
}

/** What the "Car colours" button shows of them. */
const TASTE = ["tomato", "mango", "lime", "sky", "grape", "flamingo"] as const;

const CAR_PARTS = [
  ["hull", "Ship"],
  ["bits", "Other bits"],
] as const;

/**
 * The cars' colours (1.105): all 24 from the Tide's Out garage, for her
 * hull or for the other bits (her funnels and lines), as on a car. The
 * first tap starts from what she wears, so it changes one thing.
 */
function CarColors({
  spec,
  now,
  onChange,
  onBack,
}: PaintRowsProps & { onBack: () => void }) {
  const [part, setPart] = useState<keyof CarPaint>("hull");
  const wearing = liveryOfSpec(spec, now);
  if (!wearing) return null;
  const isCar = carPaintOf(now) !== null;
  const paint = carPaintFrom(wearing);
  return (
    <>
      <div className="flex items-center gap-2 pr-10">
        <button
          type="button"
          aria-label="Back to her ship paints"
          data-testid="shipwreck-cars-back"
          onClick={onBack}
          className={`grid size-12 shrink-0 touch-manipulation place-items-center rounded-full border border-white/20 bg-slate-900/80 text-white active:scale-95 ${FOCUS}`}
        >
          <Icon name="back" className="size-6" />
        </button>
        <p role="status" className="text-base font-semibold text-white">
          {isCar ? wearing.label : "Car colours"}
        </p>
      </div>
      <div className="flex gap-2">
        {CAR_PARTS.map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={part === key}
            data-testid={`shipwreck-car-${key}`}
            onClick={() => setPart(key)}
            className={`flex min-h-12 flex-1 touch-manipulation items-center justify-center gap-2 rounded-xl border-2 px-2 text-base font-semibold text-white active:scale-95 ${FOCUS} ${
              part === key
                ? "border-sky-300 bg-sky-800/70"
                : "border-white/10 bg-sky-950/60"
            }`}
          >
            <Dot color={paint[key]} className="size-6 shrink-0" />
            {name}
          </button>
        ))}
      </div>
      <div
        data-testid="shipwreck-car-colors"
        className="grid grid-cols-6 gap-0.5"
      >
        {COLOR_IDS.map((id) => {
          const isOn = isCar && paint[part] === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={`Paint: ${COLORS[id].name}`}
              aria-pressed={isOn}
              data-testid="shipwreck-car-color"
              onClick={() => onChange(carPaintId({ ...paint, [part]: id }))}
              className={`grid h-12 touch-manipulation place-items-center rounded-xl border-2 active:scale-90 ${FOCUS} ${
                isOn ? "border-sky-300 bg-sky-800/70" : "border-transparent"
              }`}
            >
              <Dot color={id} className="size-9" />
            </button>
          );
        })}
      </div>
    </>
  );
}

interface PaintRowsProps {
  spec: ShipSpec;
  /** The livery shown now (resolved: one of hers). */
  now: string;
  /** A paint tapped. */
  onChange: (id: string) => void;
}

/**
 * The paint tray's insides: her real paints (the anchor row) above paints
 * just for fun (the sparkle row), each a little ship in its colours (56 px
 * chips), and what the last one tapped is. "Car colours" turns it over to
 * the garage's. The HUD's and the title's brush and the line-up's card
 * (1.31) share it.
 */
export function PaintRows({ spec, now, onChange }: PaintRowsProps) {
  const [said, setSaid] = useState<Help | null>(null);
  const [isCars, setIsCars] = useState(() => carPaintOf(now) !== null);
  useEffect(() => {
    if (!said) return;
    const id = setTimeout(() => setSaid(null), LIVERY_HELP_MS);
    return () => clearTimeout(id);
  }, [said]);

  const pick = (l: Livery) => {
    onChange(l.id);
    setSaid(liveryHelp(spec, l.id));
  };

  const row = (kind: "real" | "fun", list: readonly Livery[]) =>
    list.length > 0 && (
      <div data-testid={`shipwreck-paint-${kind}`} className="flex gap-2">
        <div className="flex w-10 shrink-0 flex-col items-center pt-2 text-slate-300">
          <Icon
            name={kind === "real" ? "anchor" : "sparkle"}
            className="size-6"
          />
          <span className="text-xs font-semibold">
            {kind === "real" ? "Real" : "Fun"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {list.map((l) => {
            const on = l.id === now;
            return (
              <button
                key={l.id}
                type="button"
                aria-label={`Paint: ${l.label}`}
                aria-pressed={on}
                data-testid="shipwreck-paint"
                data-livery={l.id}
                onClick={() => pick(l)}
                className={`grid size-14 touch-manipulation place-items-center rounded-xl border-2 bg-sky-950/60 active:scale-95 ${FOCUS} ${
                  on ? "border-sky-300 bg-sky-800/70" : "border-white/10"
                }`}
              >
                <PaintChip look={l.look} className="h-9 w-12" />
              </button>
            );
          })}
        </div>
      </div>
    );

  if (isCars)
    return (
      <CarColors
        spec={spec}
        now={now}
        onChange={onChange}
        onBack={() => {
          setSaid(null);
          setIsCars(false);
        }}
      />
    );

  return (
    <>
      {row("real", realLiveries(spec))}
      {row("fun", funLiveries(spec))}
      {said && (
        <div role="status" data-testid="shipwreck-livery-help">
          <p className="text-base font-semibold text-white">{said.title}</p>
          <p className="text-sm text-slate-300">{said.lines[0]}</p>
        </div>
      )}
      <button
        type="button"
        data-testid="shipwreck-cars"
        onClick={() => setIsCars(true)}
        className={`flex min-h-14 touch-manipulation items-center justify-center gap-3 rounded-xl border-2 border-white/25 bg-sky-950/60 px-3 text-lg font-bold text-white active:scale-95 ${FOCUS}`}
      >
        <span className="flex -space-x-1.5">
          {TASTE.map((id) => (
            <Dot key={id} color={id} className="size-6" />
          ))}
        </span>
        Car colours
      </button>
    </>
  );
}

/**
 * The paint brush (1.7): a tap opens her paint tray (`PaintRows`); a tap
 * on a paint paints her, live (the run goes on), and says what that paint
 * is. The tray stays open to compare; the brush or the cross closes it.
 * Not there for a ship with one paint.
 */
export default function LiveryButton({
  spec,
  livery,
  onChange,
  bubble = "left",
  style = null,
  onStyle,
  onStudioTab,
  styledSeen = true,
  onStyledSeen,
  word,
  pill,
  onOpen,
}: LiveryButtonProps) {
  const [open, setOpen] = useState(false);
  const [studio, setStudio] = useState(false);
  const isOpen = open || studio;
  useEffect(() => {
    if (!isOpen) return;
    onOpen?.(true);
    return () => onOpen?.(false);
  }, [isOpen, onOpen]);
  const now = resolveLivery(spec, livery);
  if (now === null && !onStyle) return null;
  const current = liveryOfSpec(spec, now);
  const look = current?.look ?? spec.liveries?.[0]?.look ?? null;
  const isNew = !!onStyle && !styledSeen;

  const openStudio = () => {
    setOpen(false);
    setStudio(true);
    onStyledSeen?.();
  };
  const closeStudio = () => {
    setStudio(false);
    onStudioTab?.(null);
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={
          open || studio
            ? "Close the paints"
            : now === null
              ? `${pill ? `${pill}. ` : ""}Make her yours: her name and funnels`
              : pill
                ? `${pill}: change her colours`
                : "Paint: change her colours"
        }
        aria-expanded={open || studio}
        data-testid="shipwreck-livery"
        data-current={now ?? ""}
        onClick={() => {
          if (studio) closeStudio();
          else if (now === null) openStudio();
          else setOpen((o) => !o);
        }}
        className={
          pill
            ? `pointer-events-auto relative flex min-h-12 touch-manipulation items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold active:scale-95 motion-reduce:active:scale-100 ${
                open || studio
                  ? "border-sky-300 bg-sky-600 text-white"
                  : "border-white/40 bg-slate-950/80 text-slate-50 hover:bg-slate-800"
              } ${FOCUS}`
            : `${open || studio ? ROUND_ON : ROUND} relative`
        }
      >
        {pill ? (
          <>
            <Icon name="brush" className="size-6" />
            {pill}
          </>
        ) : (
          <RoundFace icon="brush" word={word} />
        )}
        {current && !word && !pill && (
          <PaintChip
            look={current.look}
            className="absolute bottom-0.5 right-0 h-4 w-6"
          />
        )}
        {isNew && (
          <span
            data-testid="shipwreck-livery-new"
            className="absolute -left-1 -top-1 rounded-full bg-amber-400 px-1.5 text-[0.65rem] font-black uppercase text-slate-950 shadow"
          >
            New!
          </span>
        )}
      </button>
      {studio && onStyle && (
        <StyleStudio
          facts={styleFactsOf(spec)}
          look={look}
          style={style}
          onChange={onStyle}
          onClose={closeStudio}
          onTab={onStudioTab}
        />
      )}
      {open && (
        <div
          role="dialog"
          aria-label="Her paints"
          data-testid="shipwreck-paint-tray"
          className={`${PANEL} pointer-events-auto z-30 flex w-[19rem] max-w-[calc(100vw-6rem)] flex-col gap-3 p-3 text-left ${
            bubble === "left"
              ? // Beside the rail, all of it on the screen; on an upright phone
                // across its foot.
                "fixed right-[calc(max(1rem,env(safe-area-inset-right))+5rem)] max-h-[calc(100dvh-1.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto landscape:top-[calc(max(1rem,env(safe-area-inset-top))+5rem)] landscape:max-h-[calc(100dvh-7rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] short:landscape:top-[max(0.75rem,env(safe-area-inset-top))] short:landscape:max-h-[calc(100dvh-1.5rem-env(safe-area-inset-bottom))] portrait:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+6rem)] max-sm:portrait:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:portrait:left-[max(0.75rem,env(safe-area-inset-left))] max-sm:portrait:right-[max(0.75rem,env(safe-area-inset-right))] max-sm:portrait:w-auto max-sm:portrait:max-w-none"
              : // Never over the ship being painted: at the foot of an upright
                // screen, at the side of a wide one.
                "fixed portrait:bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:portrait:left-[max(0.75rem,env(safe-area-inset-left))] portrait:right-[max(0.75rem,env(safe-area-inset-right))] portrait:max-h-[calc(100dvh-1.5rem-env(safe-area-inset-top))] portrait:w-[26rem] max-sm:portrait:w-auto portrait:max-w-none landscape:right-[max(0.75rem,env(safe-area-inset-right))] landscape:top-[max(0.75rem,env(safe-area-inset-top))] landscape:max-h-[calc(100dvh-1.5rem-env(safe-area-inset-bottom))] overflow-y-auto"
          }`}
        >
          <button
            type="button"
            aria-label="Close the paints"
            data-testid="shipwreck-paint-close"
            onClick={() => setOpen(false)}
            className={`absolute right-2 top-2 grid size-10 touch-manipulation place-items-center rounded-full text-slate-300 active:scale-95 ${FOCUS}`}
          >
            <Icon name="close" className="size-5" />
          </button>
          {now !== null && (
            <PaintRows spec={spec} now={now} onChange={onChange} />
          )}
          {onStyle && (
            <button
              type="button"
              data-testid="shipwreck-studio-open"
              onClick={openStudio}
              className={`relative flex min-h-14 touch-manipulation items-center justify-center gap-2 rounded-xl border-2 border-amber-300/70 bg-gradient-to-r from-amber-500/90 via-rose-500/90 to-sky-500/90 px-3 text-lg font-bold text-white shadow-lg active:scale-95 ${FOCUS}`}
            >
              <Icon name="pencil" className="size-6" />
              Name &amp; funnels
              {isNew && (
                <span className="rounded-full bg-white px-1.5 text-xs font-black uppercase text-rose-600">
                  New!
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
