"use client";

import Link from "next/link";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import {
  addressOf,
  type Front,
  FRONTS,
  type Side,
  sidePicture,
  SIDES,
} from "./fronts";
import SnowName from "./SnowName";
import { DISPLAY, FOCUS, KEY, KEY_WORD, SHADE, TEXT, THREAD } from "./style";
import { AlbumSign } from "../inside/ui/signs";

interface TitleProps {
  front: Front;
  onFront: (front: Front) => void;
  /** On the way there. Hiding in one of her houses is the page's own. */
  onSide: (side: Side) => void;
  onAlbum: () => void;
  /** Which of the three is being told about, or none. */
  lit: Side | null;
  /** Something is up there instead of the name, and this tall. */
  news: number;
}

const PICTURE =
  "w-full object-cover transition-[filter,box-shadow,scale] duration-300 motion-reduce:transition-none";
const ON =
  "shadow-[0_0_0_2px_#ffdc98,0_0_26px_4px_rgba(255,186,84,.55)] brightness-100";
const OFF =
  "shadow-[0_0_0_1px_rgba(251,240,217,.4),0_4px_16px_rgba(8,10,20,.5)]";

/**
 * All there is to choose, on one screen and with no reading: where, as a row
 * of pictures, and how, as three. A tap on one of the three begins.
 */
export default function Title({
  front,
  onFront,
  onSide,
  onAlbum,
  lit,
  news,
}: TitleProps) {
  return (
    <div
      data-testid="title"
      className={`absolute inset-0 flex flex-col gap-4 max-sm:gap-3 short:gap-2 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <button
        type="button"
        data-testid="album-open"
        onClick={onAlbum}
        className={`absolute! top-[calc(env(safe-area-inset-top)+0.375rem)] left-[calc(env(safe-area-inset-left)+0.25rem)] z-10 ${KEY}`}
      >
        <AlbumSign className="size-7" />
        <span className={KEY_WORD}>Album</span>
      </button>
      {news > 0 ? (
        <svg
          aria-hidden="true"
          width="1"
          height={news}
          className="flex-none max-sm:mt-13"
        />
      ) : (
        <SnowName
          isSnowy={HOUSE_WORDS[front.house ?? "gran"].isSnowy}
          className={`text-center text-[clamp(3rem,11vmin,5.75rem)] leading-none max-sm:text-[2.9rem] short:-mt-2 short:text-[2.5rem] ${DISPLAY}`}
        />
      )}
      <div
        role="group"
        aria-label="Places"
        className="flex flex-none justify-center gap-x-5 gap-y-2 max-lg:gap-x-3.5 max-sm:flex-wrap short:flex-nowrap"
      >
        {FRONTS.map((f) => {
          const isOn = f.id === front.id;
          return (
            <button
              key={f.id}
              type="button"
              data-testid={`place-${f.id}`}
              aria-pressed={isOn}
              onClick={() => onFront(f)}
              className={`group flex min-w-0 max-w-44 flex-1 cursor-pointer touch-manipulation flex-col items-center gap-1.5 rounded-xl transition-[scale] duration-150 active:scale-95 motion-reduce:transition-none max-sm:max-w-[31%] max-sm:basis-[28%] max-sm:gap-1 short:max-w-30 short:basis-0 short:gap-1 ${FOCUS}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a static export: nothing to optimise */}
              <img
                src={f.picture}
                alt=""
                width={640}
                height={400}
                draggable={false}
                className={`aspect-8/5 rounded-xl ${PICTURE} ${isOn ? ON : `scale-90 brightness-90 group-hover:brightness-105 ${OFF}`}`}
              />
              <span
                className={`relative pb-1.5 text-center text-lg leading-tight text-balance max-sm:text-[0.9375rem] short:text-sm short:whitespace-nowrap ${isOn ? "text-[#ffdc98]" : "text-[#fbf0d9]/90"} ${TEXT} ${SHADE}`}
              >
                {f.name}
                {/* Not by its color alone. */}
                {isOn && <span className={THREAD} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mx-auto grid min-h-0 w-full max-w-7xl flex-1 gap-5 max-lg:gap-3.5 landscape:grid-cols-3 portrait:grid-rows-3">
        {SIDES.map(({ id, name, said }) => {
          const isLit = lit === id;
          const inside = (
            <>
              <picture>
                <source
                  media="(orientation: portrait), (max-height: 32rem)"
                  srcSet={sidePicture(id, "wide")}
                />
                {}
                <img
                  src={sidePicture(id, "tall")}
                  alt=""
                  draggable={false}
                  className={`absolute inset-0 h-full ${PICTURE} ${lit && !isLit ? "brightness-[.55]" : "group-hover:brightness-110"} ${isLit ? "scale-[1.03]" : ""}`}
                />
              </picture>
              <span
                // safe-area-ok: a shadow under the word, inside what is padded
                className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-[linear-gradient(to_top,rgba(10,7,14,.9),rgba(10,7,14,.5)_38%,transparent)]"
              />
              <span className="relative flex flex-col items-center px-3 pb-3 text-center short:pb-2">
                <span
                  className={`text-[2.6rem] leading-none text-[#fff3d8] max-lg:text-4xl max-sm:text-3xl short:text-2xl ${DISPLAY} ${SHADE}`}
                >
                  {name}
                </span>
                {isLit && (
                  <span
                    className={`tattle-say pt-1.5 text-lg leading-tight text-balance text-[#ffdc98] max-sm:text-base short:text-sm ${TEXT} ${SHADE}`}
                  >
                    {/* Its name is above it already. */}
                    {SCRIPT[said][0].replace(`${name}. `, "")}
                  </span>
                )}
              </span>
            </>
          );
          const to = addressOf(front, id);
          const own = {
            "data-testid": `side-${id}`,
            "aria-label": name,
            onClick: () => onSide(id),
            className: `group relative flex min-h-0 cursor-pointer touch-manipulation items-end justify-center overflow-hidden rounded-2xl transition-[scale,box-shadow] duration-200 active:scale-[.97] motion-reduce:transition-none ${isLit ? ON : OFF} ${FOCUS}`,
          };
          return to ? (
            <Link key={id} href={to} {...own}>
              {inside}
            </Link>
          ) : (
            <button key={id} type="button" {...own}>
              {inside}
            </button>
          );
        })}
      </div>
    </div>
  );
}
