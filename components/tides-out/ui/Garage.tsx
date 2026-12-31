"use client";

import {
  Car,
  Dices,
  Disc3,
  Flame,
  Gauge,
  PaintBucket,
  PartyPopper,
  Smile,
  Sparkles,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import {
  BACK_IDS,
  CAR_IDS,
  COLOR_IDS,
  FINISH_IDS,
  HORN_IDS,
  NOSE_IDS,
  PATTERN_IDS,
  TRAIL_IDS,
  WHEEL_IDS,
  WHO_IDS,
  type CarId,
  type ColorId,
} from "@/lib/tides-out/cars";
import { SECRETS } from "@/lib/tides-out/garage";
import {
  BACKS,
  CARS,
  COLORS,
  FINISHES,
  HORNS,
  NOSES,
  PATTERNS,
  ROOFS,
  SIZE_NAMES,
  TRAILS,
  TUNE_IDS,
  TUNES,
  WHEEL_SIZE_NAMES,
  WHEELS,
  WHOS,
  type CarLook,
  type Tune,
} from "@/lib/tides-out/looks";
import { lookNow, type Progress } from "@/lib/tides-out/progress";
import { WONK_IDS, WONKS, type WonkId } from "@/lib/tides-out/wonk";
import { bitPicture, wonkPicture } from "../pictures";
import { Close, DISPLAY, FOCUS, PAPER } from "./kit";
import { Head, Steps, Tile, Tiles } from "./tiles";

const TABS: readonly { id: string; name: string; Icon: LucideIcon }[] = [
  { id: "car", name: "Cars", Icon: Car },
  { id: "silly", name: "Silly", Icon: PartyPopper },
  { id: "paint", name: "Paint", Icon: PaintBucket },
  { id: "wheels", name: "Wheels", Icon: Disc3 },
  { id: "driver", name: "Driver", Icon: Smile },
  { id: "bits", name: "Bits", Icon: Sparkles },
  { id: "trail", name: "Trail", Icon: Flame },
  { id: "horn", name: "Horn", Icon: Volume2 },
  { id: "speed", name: "Speed", Icon: Gauge },
];

/** Tailwind has to see each one written out, so they are painted on here. */
const swatch = (id: ColorId) => (el: HTMLElement | null) =>
  el?.style.setProperty(
    "background-color",
    `#${COLORS[id].hex.toString(16).padStart(6, "0")}`
  );

const roofName = (id: (typeof ROOFS)[number]) =>
  id === "none"
    ? "Nothing"
    : id === "surfboard"
      ? "Surfboard"
      : SECRETS[id].name;

interface GarageProps {
  progress: Progress;
  onCar: (car: CarId) => void;
  onLook: (look: Partial<CarLook>) => void;
  onTune: (tune: Partial<Tune>) => void;
  onDice: () => void;
  /** What the car is instead of a car, if anything. */
  wonk: WonkId | null;
  onWonk: (id: WonkId | null) => void;
  /** A finger on the floor turns her round. */
  onSpin: (by: number) => void;
  onClose: () => void;
}

/** Beside the car on a wide screen, under it on a tall one. All of it free. */
export default function Garage({
  progress,
  onCar,
  onLook,
  onTune,
  onDice,
  wonk,
  onWonk,
  onSpin,
  onClose,
}: GarageProps) {
  const [tab, setTab] = useState("car");
  const list = useRef<HTMLDivElement>(null);
  const finger = useRef<{ id: number; x: number } | null>(null);
  const look = lookNow(progress);
  const pick = <K extends keyof CarLook>(key: K, value: CarLook[K]) =>
    onLook({ [key]: value } as Partial<CarLook>);

  const paints = (key: "a" | "b", name: string) => (
    <>
      <Head>{name}</Head>
      <ul className="grid grid-cols-6 gap-2 min-[420px]:grid-cols-8 sm:grid-cols-12 landscape:grid-cols-6 lg:landscape:grid-cols-8">
        {COLOR_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-label={COLORS[id].name}
              aria-pressed={look[key] === id}
              data-testid={`${key}-${id}`}
              onClick={() => pick(key, id)}
              ref={swatch(id)}
              className={`aspect-square w-full touch-manipulation rounded-full border-4 border-[#12343b] active:scale-90 ${look[key] === id ? "outline outline-[5px] outline-[#f2571a]" : ""} ${FOCUS}`}
            />
          </li>
        ))}
      </ul>
    </>
  );
  /** A page of pictures for one part of the look. */
  const bits = <K extends "nose" | "roof" | "back" | "who" | "wheels">(
    key: K,
    ids: readonly CarLook[K][],
    nameOf: (id: CarLook[K]) => string
  ) => (
    <Tiles>
      {ids.map((id) => (
        <li key={id}>
          <Tile
            isOn={look[key] === id}
            name={nameOf(id)}
            src={id === "none" ? undefined : bitPicture(key, id)}
            onClick={() => pick(key, id)}
            testId={`${key}-${id}`}
          >
            <span className={`${DISPLAY} text-4xl`}>×</span>
          </Tile>
        </li>
      ))}
    </Tiles>
  );

  return (
    <>
      <div
        data-testid="turntable"
        aria-hidden="true"
        className="absolute inset-0 z-10 touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          finger.current = { id: e.pointerId, x: e.clientX };
        }}
        onPointerMove={(e) => {
          const f = finger.current;
          if (f?.id !== e.pointerId) return;
          onSpin((e.clientX - f.x) * 0.012);
          f.x = e.clientX;
        }}
        onPointerUp={() => (finger.current = null)}
        onPointerCancel={() => (finger.current = null)}
      />
      <section
        role="dialog"
        aria-label="Garage"
        data-testid="garage"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
        className={`to-rise pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex h-[60%] flex-col border-t-[6px] border-[#12343b] landscape:inset-x-auto landscape:inset-y-0 landscape:right-0 landscape:h-auto landscape:w-[min(54%,33rem)] landscape:border-t-0 landscape:border-l-[6px] landscape:pt-[env(safe-area-inset-top)] ${PAPER} ${SAFE_BOTTOM}`}
      >
        <header
          className={`flex items-center gap-2.5 pt-2.5 pb-2 landscape:pl-3 ${SAFE_SIDES}`}
        >
          <h2
            data-testid="car-name"
            className={`${DISPLAY} min-w-0 flex-1 text-3xl leading-[0.95] text-[#d8430c] sm:text-4xl short:text-2xl`}
          >
            {CARS[progress.car].name}
          </h2>
          <button
            type="button"
            data-testid="dice"
            aria-label="Surprise me: any paint, any bits"
            onClick={onDice}
            className={`flex min-h-14 shrink-0 touch-manipulation items-center gap-2 rounded-2xl border-4 border-[#12343b] bg-[#ffb52e] px-3 text-xl font-extrabold shadow-[0_4px_0_#12343b] active:translate-y-1 active:shadow-none ${FOCUS}`}
          >
            <Dices className="size-8" strokeWidth={2.5} aria-hidden="true" />
            Mix!
          </button>
          <Close onClick={onClose} testId="garage-close" />
        </header>
        <div
          role="tablist"
          aria-label="Garage"
          className={`flex shrink-0 gap-0.5 landscape:pl-3 ${SAFE_SIDES}`}
        >
          {TABS.map(({ id, name, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={id === tab}
              data-testid={`tab-${id}`}
              onClick={() => {
                setTab(id);
                list.current?.scrollTo({ top: 0 });
              }}
              className={`flex min-h-14 min-w-0 flex-auto touch-manipulation flex-col items-center justify-center rounded-t-xl border-[3px] border-b-0 border-[#12343b] text-[0.62rem] leading-none font-bold sm:text-sm short:text-[0.62rem] ${id === tab ? "bg-[#12343b] text-[#fff3dc]" : "bg-[#fffaf0]"} ${FOCUS}`}
            >
              <Icon
                className="mb-0.5 size-6 sm:size-7"
                strokeWidth={2.5}
                aria-hidden="true"
              />
              {name}
            </button>
          ))}
        </div>
        <div
          ref={list}
          className={`min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain border-t-4 border-[#12343b] py-3 landscape:pl-3 ${SAFE_SIDES}`}
        >
          {tab === "car" && (
            <>
              <Steps
                name="How big"
                names={SIZE_NAMES}
                at={look.size}
                onPick={(i) => pick("size", i)}
                testId="size"
              />
              <div className="mt-3">
                <Tiles>
                  {CAR_IDS.map((id) => (
                    <li key={id}>
                      <Tile
                        isOn={progress.car === id}
                        name={CARS[id].name}
                        src={bitPicture("car", id)}
                        onClick={() => onCar(id)}
                        testId={`car-${id}`}
                      />
                    </li>
                  ))}
                </Tiles>
              </div>
            </>
          )}
          {tab === "silly" && (
            <Tiles>
              <li>
                <Tile
                  isOn={wonk === null}
                  name="Just a car"
                  src={bitPicture("car", progress.car)}
                  onClick={() => onWonk(null)}
                  testId="wonk-none"
                />
              </li>
              {WONK_IDS.map((id) => (
                <li key={id}>
                  <Tile
                    isOn={wonk === id}
                    name={WONKS[id].name}
                    src={wonkPicture(id)}
                    onClick={() => onWonk(id)}
                    testId={`wonk-${id}`}
                  >
                    <PartyPopper
                      className="size-12"
                      strokeWidth={2.25}
                      aria-hidden="true"
                    />
                  </Tile>
                </li>
              ))}
            </Tiles>
          )}
          {tab === "paint" && (
            <>
              {paints("a", "Paint")}
              {paints("b", "And the other bits")}
              <Head>Pattern</Head>
              <Tiles>
                {PATTERN_IDS.map((id) => (
                  <li key={id}>
                    <Tile
                      isOn={look.pattern === id}
                      name={PATTERNS[id]}
                      src={bitPicture("pattern", id)}
                      onClick={() => pick("pattern", id)}
                      testId={`pattern-${id}`}
                    />
                  </li>
                ))}
              </Tiles>
              <Head>Shine</Head>
              <Tiles>
                {FINISH_IDS.map((id) => (
                  <li key={id}>
                    <Tile
                      isOn={look.finish === id}
                      name={FINISHES[id]}
                      src={bitPicture("finish", id)}
                      onClick={() => pick("finish", id)}
                      testId={`finish-${id}`}
                    />
                  </li>
                ))}
              </Tiles>
            </>
          )}
          {tab === "wheels" && (
            <>
              <Steps
                name="How big are the wheels"
                names={WHEEL_SIZE_NAMES}
                at={look.wheelSize}
                onPick={(i) => pick("wheelSize", i)}
                testId="wheel-size"
              />
              <div className="mt-3">
                {bits("wheels", WHEEL_IDS, (id) => WHEELS[id])}
              </div>
            </>
          )}
          {tab === "driver" && bits("who", WHO_IDS, (id) => WHOS[id])}
          {tab === "bits" && (
            <>
              <Head>On the roof</Head>
              {bits("roof", ROOFS, roofName)}
              <Head>On the back</Head>
              {bits("back", BACK_IDS, (id) => BACKS[id])}
              <Head>On the nose</Head>
              {bits("nose", NOSE_IDS, (id) => NOSES[id])}
            </>
          )}
          {tab === "trail" && (
            <Tiles>
              {TRAIL_IDS.map((id) => (
                <li key={id}>
                  <Tile
                    isOn={look.trail === id}
                    name={TRAILS[id]}
                    src={bitPicture("trail", id)}
                    onClick={() => pick("trail", id)}
                    testId={`trail-${id}`}
                  />
                </li>
              ))}
            </Tiles>
          )}
          {tab === "horn" && (
            <ul className="grid grid-cols-2 gap-2.5">
              {HORN_IDS.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={look.horn === id}
                    data-testid={`horn-${id}`}
                    onClick={() => pick("horn", id)}
                    className={`flex min-h-16 w-full touch-manipulation items-center gap-2.5 rounded-2xl border-4 px-3 text-left text-xl leading-none font-extrabold active:scale-95 ${look.horn === id ? "border-[#f2571a] bg-[#f2571a] text-white" : "border-[#12343b] bg-[#fffaf0]"} ${FOCUS}`}
                  >
                    <Volume2
                      className="size-7 shrink-0"
                      strokeWidth={2.75}
                      aria-hidden="true"
                    />
                    {HORNS[id]}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {tab === "speed" &&
            TUNE_IDS.map((id) => (
              <div key={id} className="mb-5">
                <Head>{TUNES[id].name}</Head>
                <p className="-mt-1.5 mb-2 text-lg leading-tight font-medium text-[#3d575c]">
                  {TUNES[id].what}
                </p>
                <Steps
                  name={TUNES[id].name}
                  names={["1", "2", "3", "4", "5"]}
                  at={progress.tune[id]}
                  onPick={(i) => onTune({ [id]: i })}
                  testId={`tune-${id}`}
                />
              </div>
            ))}
        </div>
      </section>
    </>
  );
}
