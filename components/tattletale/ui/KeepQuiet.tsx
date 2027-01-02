"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";
import { isUsingKid } from "@/lib/tattletale/gran/act";
import { gapTo } from "@/lib/tattletale/gran/view";
import { isHid } from "@/lib/tattletale/kid";
import { cueOn, type Lesson, newLesson } from "@/lib/tattletale/lesson";
import type { Quiet, QuietId } from "@/lib/tattletale/quiet";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Game } from "../engine/Game";
import { kidPoint } from "../engine/layout";
import { note, taughtOf, type Waits, waitsFor } from "../lessons";
import type { Frames } from "./Hud";
import QuietPicture, { type QuietView, SIZE, spotOf } from "./QuietPicture";
import { DISPLAY, GLOW, SHADE, TEXT } from "./style";

interface KeepQuietProps {
  frames: Frames;
  game: RefObject<Game | null>;
  /** You are being shown that one, from now on; null: it is your turn. */
  onShow: (id: QuietId | null) => void;
}

/** As far as this is all the way over, in pixels. */
const SLIDE = 62;
/** Nobody has to be more exact than a fingertip. */
const TIP = 46;
/** You are under the thumb if you are as near to the corner as this. */
const CLEAR = 250;
const NOBODY = { isDown: false, lean: 0, caught: null };
/** Seconds: "Yes!", and then the way down to where you play it. */
const PRAISE = 0.75;
const YOURS = 1.15;

/** How far down the picture it is shown: over it are the words. */
const MID = 0.55;

/** The game that is being shown, and how far that has got. */
interface Shown {
  /** The real one, which waits for it. */
  of: Quiet;
  how: Waits;
  lesson: Lesson;
  /** Seconds since it was over. */
  after: number;
}

/**
 * By the thumb, while Gran is near: whichever small game it is (quiet.ts),
 * and the giggle itself round the rim. Only there when it is wanted, and
 * nothing in it says what she thinks.
 *
 * The first times, time stops and a hand plays it for you, large, in the
 * middle of the picture; then it goes down to where you play it (lesson.ts).
 */
export default function KeepQuiet({ frames, game, onShow }: KeepQuietProps) {
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<QuietView>(null);
  const dark = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const cue = useRef<HTMLParagraphElement>(null);
  const held = useRef<{ id: number; x: number; from: number } | null>(null);
  const tell = useRef(onShow);
  useLayoutEffect(() => {
    tell.current = onShow;
  });

  useLayoutEffect(() => {
    let last: Quiet | null = null;
    let shown: Shown | null = null;
    let time = 0;

    /** Large and in the middle, or in its own corner. */
    const place = (isMiddle: boolean) => {
      const el = root.current!;
      el.dataset.big = String(isMiddle);
      dark.current!.dataset.on = String(isMiddle);
      if (!isMiddle) {
        el.style.transform = "";
        return;
      }
      const all = dark.current!.getBoundingClientRect();
      // Where it is laid out, whatever it has been moved by.
      el.style.transform = "";
      const box = el.getBoundingClientRect();
      const big = Math.min(all.width * 0.72, all.height * 0.5, 380);
      const dx = all.left + all.width / 2 - (box.left + box.width / 2);
      const dy = all.top + all.height * MID - (box.top + box.height / 2);
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${(big / box.width).toFixed(3)})`;
      // Over the word of the moment, which grows with the picture.
      line.current!.style.bottom = `${(all.height * (1 - MID) + big / 2 + (30 * big) / box.width + 12).toFixed(0)}px`;
    };
    const end = (g: Game) => {
      if (!shown) return;
      if (g.waits) g.waits = null;
      shown = null;
      view.current!.show(null, NOBODY, 0);
      place(false);
      tell.current(null);
    };

    const onFrame = (g: Game) => {
      const dt = Math.max(0, Math.min(0.1, g.time - time));
      time = g.time;
      const { round: r } = g;
      const { kid } = r;
      const el = root.current!;
      const q = kid.quiet;
      const isClose = r.phase === "hunt" && (gapTo(r) < 3.6 || isUsingKid(r));
      const isOn =
        g.mode === "play" &&
        isHid(r) &&
        !r.ending &&
        (q !== null || isClose || kid.giggle > 0.05);
      const isNew = isOn && (el.hidden || (q && el.dataset.game === "idle"));
      if (el.hidden === isOn) el.hidden = !isOn;
      if (shown && (!isOn || q !== shown.of)) end(g);
      if (!isOn) {
        last = null;
        return;
      }
      // Never over you, or over what she is doing to you.
      if (isNew) {
        const v = { x: 0, y: 0, z: 0 };
        kidPoint(r, v);
        const { x, y } = g.eye.toScreen(v.x, v.y, v.z);
        const box = el.parentElement!;
        const all = box.parentElement!;
        // On a phone held upright the whole house is above it (eye.ts).
        const isUpright =
          all.clientWidth < 640 && all.clientHeight > all.clientWidth;
        box.dataset.side =
          !isUpright &&
          x > all.clientWidth - CLEAR &&
          y > all.clientHeight - CLEAR
            ? "left"
            : "right";
      }
      el.dataset.game = q?.id ?? "idle";
      if (q !== last) {
        last = q;
        const how = q && waitsFor(taughtOf(q.id));
        if (q && how) {
          shown = { of: q, how, lesson: newLesson(q.id), after: 0 };
          line.current!.textContent = SCRIPT[`how-${q.id}`][0];
          g.wait(how);
          held.current = null;
          place(how === "watch");
          tell.current(q.id);
        }
      }
      // You played, so it is your turn.
      if (shown && !g.waits) end(g);
      if (shown) {
        const { lesson } = shown;
        el.dataset.down = "false";
        lesson.step(dt);
        if (lesson.isDone) shown.after += dt;
        const isYours = shown.after > PRAISE;
        if (isYours && el.dataset.big === "true") place(false);
        write(
          isYours ? "Your turn!" : lesson.isDone ? "Yes!" : cueOn(lesson.q)
        );
        if (isYours) {
          // The real one, as it will be when you begin.
          view.current!.draw(q, kid.touch, kid.giggle);
          view.current!.show(null, NOBODY, 0);
        } else {
          view.current!.draw(lesson.q, lesson.hand, lesson.q.strain);
          view.current!.show(lesson.q, lesson.hand, dt);
        }
        if (shown.after > PRAISE + YOURS) {
          note(shown.of.id, "seen");
          end(g);
        }
        return;
      }
      el.dataset.down = String(kid.touch.isDown);
      view.current!.draw(q, kid.touch, kid.giggle);
      // A word of help, until it is known.
      write(q && waitsFor(taughtOf(q.id)) ? cueOn(q) : "");
    };
    const write = (words: string) => {
      if (cue.current!.textContent !== words) cue.current!.textContent = words;
    };
    frames.add(onFrame);
    return () => {
      frames.delete(onFrame);
      if (shown) tell.current(null);
    };
  }, [frames]);

  const hands = () => game.current?.hands;
  const quiet = () => game.current?.round.kid.quiet ?? null;
  const release = (e: React.PointerEvent) => {
    if (held.current?.id !== e.pointerId) return;
    held.current = null;
    hands()?.hush(false);
  };
  return (
    <>
      {/* The house goes dark while you are shown; taps do nothing yet. */}
      <div
        ref={dark}
        data-testid="shown"
        data-on="false"
        // safe-area-ok: the dark itself; what is in it keeps to the middle
        className="group/dark pointer-events-none absolute inset-0 bg-[#070b1e]/72 opacity-0 transition-opacity duration-300 data-[on=true]:pointer-events-auto data-[on=true]:opacity-100"
      >
        <p
          ref={line}
          className={`absolute left-1/2 w-[min(34rem,86vw)] -translate-x-1/2 text-center text-2xl leading-snug text-balance text-[#fbf0d9] max-sm:text-xl short:text-lg ${TEXT} ${SHADE}`}
        />
      </div>
      <div
        className={`pointer-events-none absolute right-0 bottom-0 max-sm:bottom-12 data-[side=left]:right-auto data-[side=left]:bottom-14 data-[side=left]:left-0 ${SAFE_INSETS}`}
      >
        <div
          ref={root}
          hidden
          data-testid="quiet"
          role="button"
          tabIndex={-1}
          aria-label="Keep the giggle in."
          className={`pointer-events-auto relative size-40 cursor-pointer rounded-full touch-none select-none [-webkit-touch-callout:none] transition-transform duration-500 ease-in-out data-[big=true]:duration-0 data-[game=idle]:pointer-events-none motion-reduce:transition-none max-sm:size-36 short:size-36 [&[hidden]]:hidden ${GLOW}`}
          onPointerDown={(e) => {
            const g = game.current;
            if (g?.waits === "watch") return;
            const q = quiet();
            // Any finger catches a titter, whatever the first one is doing.
            if (!held.current) {
              e.currentTarget.setPointerCapture(e.pointerId);
              held.current = {
                id: e.pointerId,
                x: e.clientX,
                from: q?.id === "balance" ? q.lean : 0,
              };
              hands()?.hush(true);
            }
            if (q?.id !== "titters") return;
            const box = e.currentTarget.getBoundingClientRect();
            const k = SIZE / box.width;
            const x = (e.clientX - box.left) * k;
            const y = (e.clientY - box.top) * k;
            let best = -1;
            let least = TIP;
            q.all.forEach((b, i) => {
              if (b.went || q.t < b.at) return;
              const at = spotOf(b);
              const gap = Math.hypot(at.x - x, at.y - y);
              if (gap >= least) return;
              least = gap;
              best = i;
            });
            if (best >= 0) hands()?.pop(best);
          }}
          onPointerMove={(e) => {
            const h = held.current;
            if (h?.id !== e.pointerId || quiet()?.id !== "balance") return;
            hands()?.lean(h.from + (e.clientX - h.x) / SLIDE);
          }}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <QuietPicture ref={view} />
          <p
            ref={cue}
            data-testid="quiet-cue"
            className={`pointer-events-none absolute inset-x-[-2rem] bottom-full mb-1 text-center text-2xl leading-none whitespace-nowrap text-[#ffdc98] ${DISPLAY} ${SHADE}`}
          />
        </div>
      </div>
    </>
  );
}
