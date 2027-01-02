"use client";

import Link from "next/link";
import { HOUSE_IDS } from "@/lib/tattletale/house";
import type { HouseId } from "@/lib/tattletale/types";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import { FOCUS, SHADE, TEXT } from "./style";

/** Taken from the game by scripts/tattletale-pictures.mjs, and kept for a year:
 * one that changes needs the next folder. */
export const housePicture = (id: HouseId | "inside") =>
  `/tattletale-houses/v1/${id}.webp`;

const TILE = `pointer-events-auto flex min-w-0 max-w-[min(13rem,22vh)] sm:max-w-[min(13rem,24vh)] flex-1 cursor-pointer touch-manipulation flex-col items-center gap-1.5 rounded-xl transition-[scale] duration-150 active:scale-95 motion-reduce:transition-none short:w-30 short:max-w-none short:gap-0.5 ${FOCUS}`;
const NAME = `text-center text-lg leading-tight text-balance max-sm:text-base sm:whitespace-nowrap short:text-sm short:whitespace-nowrap ${TEXT} ${SHADE}`;

interface HousesProps {
  house: HouseId;
  onHouse: (id: HouseId) => void;
  /** On your way into the real room. */
  onInside?: () => void;
  className?: string;
}

/**
 * Where to: a picture of each, and the one you are at has its lamps on. They
 * share the width, so a third and a fourth are only smaller; on a phone on its
 * side they go down the edge, two to a column. The last one is Gran's house as
 * a room you stand in yourself: a game of its own, so a tap goes there.
 */
export default function Houses({
  house,
  onHouse,
  onInside,
  className,
}: HousesProps) {
  return (
    <div
      role="group"
      aria-label="Houses"
      className={`flex w-full justify-center gap-4 sm:gap-6 short:grid short:w-auto short:grid-flow-col short:grid-rows-2 short:justify-start short:gap-x-3 short:gap-y-1.5 ${className ?? ""}`}
    >
      {HOUSE_IDS.map((id) => {
        const isOn = id === house;
        return (
          <button
            key={id}
            type="button"
            data-testid={`house-${id}`}
            aria-pressed={isOn}
            onClick={() => onHouse(id)}
            className={`group ${TILE}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={housePicture(id)}
              alt=""
              width={640}
              height={400}
              draggable={false}
              className={`h-auto w-full rounded-xl transition-[filter,box-shadow] duration-300 motion-reduce:transition-none ${isOn ? "shadow-[0_0_0_2px_#ffdc98,0_0_26px_4px_rgba(255,186,84,.55)]" : "brightness-[.72] saturate-[.85] shadow-[0_0_0_1px_rgba(251,240,217,.45),0_4px_16px_rgba(8,10,20,.5)] group-hover:brightness-90"}`}
            />
            <span
              className={`${NAME} ${isOn ? "text-[#ffdc98]" : "text-[#fbf0d9]/85"}`}
            >
              {HOUSE_WORDS[id].name}
            </span>
          </button>
        );
      })}
      <Link
        href="/tattletale/inside"
        data-testid="go-inside"
        onClick={onInside}
        className={`group ${TILE}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={housePicture("inside")}
          alt=""
          width={640}
          height={400}
          draggable={false}
          className="h-auto w-full rounded-xl shadow-[0_0_0_1px_rgba(251,240,217,.45),0_4px_16px_rgba(8,10,20,.5)] group-hover:brightness-110"
        />
        <span className={`${NAME} text-[#fbf0d9]`}>Go inside!</span>
      </Link>
    </div>
  );
}
