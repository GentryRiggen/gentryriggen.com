"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { getShip } from "@/lib/shipwreck/ships";
import { fullNameOf, MADE_UP, shortNameOf } from "@/lib/shipwreck/ships/names";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import {
  ALL_STICKERS,
  BOOK_STICKERS,
  STICKER_PAGES,
  earnedCount,
  type Sticker,
} from "@/lib/shipwreck/stickers";
import Icon from "./Icon";
import ShipThumb from "./ShipThumb";
import StickerBadge from "./StickerBadge";
import { FOCUS, PRIMARY, ROUND } from "./styles";

/**
 * The Captain's sticker book (1.60): a cover with the book-wide stickers
 * and the count, then one page per ship (`STICKER_PAGES`, the title's
 * order) with the stickers she can earn. Earned ones are bright; the rest
 * are grey outlines with a plain hint. Turn pages with the arrows, a
 * swipe, the arrow keys, or a ship in the row at the bottom.
 */
interface StickerBookProps {
  /** The stickers earned (the save's). */
  earned: readonly string[];
  /** The chosen ship: "Open the book" opens her page. */
  ship: ShipId;
  onBack: () => void;
}

/** Page 0 is the cover; page i is `STICKER_PAGES[i - 1]`. */
const PAGES = STICKER_PAGES.length + 1;

interface StickerCellProps {
  sticker: Sticker;
  earned: boolean;
}

function StickerCell({ sticker, earned }: StickerCellProps) {
  return (
    <li
      data-testid={`shipwreck-sticker-${sticker.id}`}
      data-earned={earned}
      className="flex flex-col items-center gap-1.5 text-center"
    >
      <span className="sr-only">
        {earned
          ? `${sticker.label}: earned!`
          : `${sticker.label}: not yet. ${sticker.hint}.`}
      </span>
      <StickerBadge
        sticker={sticker}
        earned={earned}
        className="w-full max-w-[8.5rem] sm:max-w-[10rem]"
      />
      {!earned && (
        <span
          aria-hidden="true"
          className="max-w-[10rem] text-sm font-semibold leading-snug text-slate-600"
        >
          {sticker.hint}
        </span>
      )}
    </li>
  );
}

export default function StickerBook({
  earned,
  ship,
  onBack,
}: StickerBookProps) {
  const [page, setPage] = useState(0);
  const has = useCallback((id: string) => earned.includes(id), [earned]);
  const total = ALL_STICKERS.length;
  const count = earnedCount(earned);

  const turn = useCallback(
    (by: number) => setPage((p) => Math.min(PAGES - 1, Math.max(0, p + by))),
    []
  );
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => backRef.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") turn(-1);
      else if (e.key === "ArrowRight") turn(1);
      else if (e.key === "Escape") onBack();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn, onBack]);

  // A sideways swipe on the page turns it (a scroll up or down does not).
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
      turn(dx < 0 ? 1 : -1);
  };

  // Keep the open page's tab in view in the row at the bottom.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = strip.current;
    const tab = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [page]);

  const shipPage = page > 0 ? STICKER_PAGES[page - 1] : null;

  return (
    <div
      data-testid="shipwreck-stickers"
      className={`absolute inset-0 z-20 flex flex-col gap-2 bg-slate-950/85 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mx-auto flex w-full max-w-5xl items-center gap-3">
        <button
          ref={backRef}
          type="button"
          aria-label="Back to the title"
          data-testid="shipwreck-stickers-back"
          onClick={onBack}
          className={ROUND}
        >
          <Icon name="back" className="size-8" />
        </button>
        <h1 className="min-w-0 flex-1 text-2xl font-semibold leading-tight text-white sm:text-4xl short:text-xl">
          Captain&apos;s sticker book
        </h1>
        <p
          data-testid="shipwreck-stickers-count"
          aria-label={`${count} of ${total} stickers`}
          className="flex shrink-0 items-center gap-1 rounded-full bg-pink-400/20 px-3 py-1 text-lg font-bold text-pink-100"
        >
          <Icon name="sticker" className="size-6" />
          {count}
          <span className="text-sm font-semibold text-pink-100/70">
            / {total}
          </span>
        </p>
      </div>

      <section
        key={page}
        data-testid="shipwreck-stickers-page"
        data-page={shipPage ? shipPage.ship : "cover"}
        aria-label={
          shipPage
            ? `${fullNameOf(getShip(shipPage.ship))}'s page`
            : "The cover"
        }
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipe.current = null;
        }}
        className="sw-pop-in mx-auto flex min-h-0 w-full max-w-5xl flex-1 touch-pan-y flex-col overflow-y-auto overscroll-contain rounded-3xl border-4 border-amber-900/50 bg-amber-50 p-4 text-slate-900 shadow-2xl shadow-black/60 sm:p-6"
      >
        {shipPage ? (
          <ShipPage
            ship={shipPage.ship}
            stickers={shipPage.stickers}
            has={has}
          />
        ) : (
          <Cover
            count={count}
            total={total}
            has={has}
            onOpen={() =>
              setPage(1 + STICKER_PAGES.findIndex((p) => p.ship === ship))
            }
          />
        )}
      </section>

      <nav
        aria-label="Pages"
        className="mx-auto flex w-full max-w-5xl items-center gap-2"
      >
        <button
          type="button"
          aria-label="Page before"
          data-testid="shipwreck-stickers-prev"
          disabled={page === 0}
          onClick={() => turn(-1)}
          className={`${ROUND} size-14 disabled:opacity-30 short:size-12`}
        >
          <Icon name="back" className="size-7" />
        </button>
        <div
          ref={strip}
          className="flex min-w-0 flex-1 snap-x gap-1 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <PageTab
            label="Cover"
            current={page === 0}
            onClick={() => setPage(0)}
            testId="shipwreck-stickers-tab-cover"
          >
            <Icon name="book" className="size-5" />
          </PageTab>
          {STICKER_PAGES.map((p, i) => {
            const s = getShip(p.ship);
            const got = p.stickers.filter((k) => has(k.id)).length;
            const full = got === p.stickers.length;
            return (
              <PageTab
                key={p.ship}
                label={`${shortNameOf(s)} ${got}/${p.stickers.length}`}
                current={page === i + 1}
                onClick={() => setPage(i + 1)}
                testId={`shipwreck-stickers-tab-${p.ship}`}
                full={full}
              >
                <ShipThumb ship={p.ship} className="h-9 w-16 rounded-md" />
              </PageTab>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Next page"
          data-testid="shipwreck-stickers-next"
          disabled={page === PAGES - 1}
          onClick={() => turn(1)}
          className={`${ROUND} size-14 disabled:opacity-30 short:size-12`}
        >
          <Icon name="back" className="size-7 rotate-180" />
        </button>
      </nav>
    </div>
  );
}

interface PageTabProps {
  label: string;
  current: boolean;
  onClick: () => void;
  testId: string;
  full?: boolean;
  children: React.ReactNode;
}

function PageTab({
  label,
  current,
  onClick,
  testId,
  full = false,
  children,
}: PageTabProps) {
  return (
    <button
      type="button"
      aria-current={current ? "page" : undefined}
      aria-label={label}
      data-testid={testId}
      onClick={onClick}
      className={`flex min-h-12 shrink-0 snap-center touch-manipulation flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-1 text-xs font-semibold active:scale-95 ${
        current
          ? "border-pink-300/80 bg-pink-500/30 text-white ring-2 ring-pink-400/60"
          : full
            ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
            : "border-white/10 bg-slate-950/60 text-slate-300"
      } ${FOCUS}`}
    >
      {children}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

interface CoverProps {
  count: number;
  total: number;
  has: (id: string) => boolean;
  onOpen: () => void;
}

function Cover({ count, total, has, onOpen }: CoverProps) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="flex flex-col items-center gap-1">
        <Icon name="anchor" className="size-12 text-amber-800" />
        <h2 className="text-3xl font-black leading-tight tracking-wide text-amber-950 sm:text-5xl">
          Captain&apos;s Sticker Book
        </h2>
        <p className="text-lg font-semibold text-amber-900">
          {count === 0
            ? "Play to earn stickers for every ship!"
            : `You have ${count} of ${total} stickers!`}
        </p>
        <svg
          aria-hidden="true"
          viewBox="0 0 100 4"
          preserveAspectRatio="none"
          className="mt-1 h-3 w-64 max-w-full overflow-hidden rounded-full bg-amber-200"
        >
          <rect
            width={(100 * count) / Math.max(1, total)}
            height={4}
            className="fill-pink-500"
          />
        </svg>
      </div>
      <ul className="grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {BOOK_STICKERS.map((s) => (
          <StickerCell key={s.id} sticker={s} earned={has(s.id)} />
        ))}
      </ul>
      <button
        type="button"
        data-testid="shipwreck-stickers-open"
        onClick={onOpen}
        className={PRIMARY}
      >
        <Icon name="book" className="size-7" />
        Open the book
      </button>
    </div>
  );
}

interface ShipPageProps {
  ship: ShipId;
  stickers: readonly Sticker[];
  has: (id: string) => boolean;
}

function ShipPage({ ship, stickers, has }: ShipPageProps) {
  const spec = getShip(ship);
  const got = stickers.filter((s) => has(s.id)).length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-3xl font-black leading-tight text-slate-900 sm:text-4xl">
            {fullNameOf(spec)}
          </h2>
          <p className="text-base font-semibold text-slate-600">
            {MADE_UP.has(ship) ? "A made-up ship" : spec.year} ·{" "}
            <span
              data-testid="shipwreck-stickers-page-count"
              className={got === stickers.length ? "text-pink-700" : ""}
            >
              {got} of {stickers.length} stickers
              {got === stickers.length ? " — all of them!" : ""}
            </span>
          </p>
        </div>
        <ShipThumb
          ship={ship}
          eager
          className="w-40 rounded-xl border-4 border-white shadow-md shadow-black/30 sm:w-56 short:w-32"
        />
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
        {stickers.map((s) => (
          <StickerCell key={s.id} sticker={s} earned={has(s.id)} />
        ))}
      </ul>
    </div>
  );
}
