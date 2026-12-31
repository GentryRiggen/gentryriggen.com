"use client";

import {
  Car,
  Dices,
  Disc3,
  Gauge,
  Lightbulb,
  PaintBucket,
  PartyPopper,
  Smile,
  Sparkles,
  Volume2,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import {
  BACK_IDS,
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
import {
  EXHAUST_IDS,
  EXHAUSTS,
  flipKit,
  hasKit,
  KIT_IDS,
  KITS,
  LIGHT_IDS,
  LIGHTS,
  RIDE_NAMES,
  RIM_IDS,
  RIMS,
  STRIPE_IDS,
  STRIPES,
  TINT_IDS,
  TINTS,
  TYRE_IDS,
  TYRES,
  WIDTH_NAMES,
  type KitId,
} from "@/lib/tides-out/custom";
import type { FarId } from "@/lib/tides-out/far/places";
import { SECRETS } from "@/lib/tides-out/garage";
import type { PlaceId } from "@/lib/tides-out/lands";
import {
  BACKS,
  CARS,
  COLORS,
  FINISHES,
  HORNS,
  NEW_CARS,
  NOSES,
  PATTERNS,
  REAL_CARS,
  ROOFS,
  SILLY_CARS,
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
import { buildsOf, lookNow, type Progress } from "@/lib/tides-out/progress";
import { WONK_IDS, WONKS, type WonkId } from "@/lib/tides-out/wonk";
import { bitPicture, wonkPicture } from "../pictures";
import EarnedShelf from "./EarnedShelf";
import PrizeShelf from "./PrizeShelf";
import { Close, DISPLAY, FOCUS, PAPER } from "./kit";
import { Builds, Lights, NumberPad, Plates, shopAt, Subs } from "./Shop";
import { Head, Steps, Tile, Tiles } from "./tiles";

const TABS: readonly { id: string; name: string; Icon: LucideIcon }[] = [
  { id: "car", name: "Cars", Icon: Car },
  { id: "silly", name: "Silly", Icon: PartyPopper },
  { id: "paint", name: "Paint", Icon: PaintBucket },
  { id: "wheels", name: "Wheels", Icon: Disc3 },
  { id: "bits", name: "Parts", Icon: Wrench },
  { id: "lights", name: "Lights", Icon: Lightbulb },
  { id: "driver", name: "Driver", Icon: Smile },
  { id: "fun", name: "Fun", Icon: Sparkles },
  { id: "speed", name: "Speed", Icon: Gauge },
];
/** Pages within a tab; the first is where it opens. */
const SUBS: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  car: [
    ["cars", "Cars"],
    ["builds", "My builds"],
  ],
  paint: [
    ["color", "Colour"],
    ["shine", "Shine"],
    ["stripe", "Stripes"],
    ["pattern", "Pattern"],
    ["number", "Number"],
  ],
  wheels: [
    ["rims", "Rims"],
    ["tyres", "Tyres"],
    ["height", "Height"],
    ["wacky", "Silly"],
  ],
  bits: [
    ["body", "Body"],
    ["back", "Back"],
    ["pipes", "Pipes"],
    ["nose", "Nose"],
    ["roof", "Roof"],
  ],
  lights: [
    ["neon", "Under"],
    ["lamps", "Lamps"],
    ["glass", "Windows"],
  ],
  fun: [
    ["trail", "Trail"],
    ["horn", "Horn"],
  ],
};
/** Wheels the real cars came with, that the rims page has by the same name. */
const SAME_AS_RIMS: ReadonlySet<string> = new Set([
  "alloy",
  "mesh",
  "dish",
  "wire",
]);
export type LookedAt = "wheel" | "rear" | "front" | "low" | "side" | null;
/** What the camera goes to see. */
const EYE_ON: Readonly<Record<string, LookedAt>> = {
  rims: "wheel",
  tyres: "wheel",
  wacky: "wheel",
  height: "side",
  back: "rear",
  pipes: "rear",
  nose: "front",
  neon: "low",
  lamps: "front",
  number: "side",
};
const KIT_EYE: Readonly<Record<KitId, LookedAt>> = {
  splitter: "front",
  skirts: "side",
  diffuser: "rear",
  arches: "side",
  scoop: "front",
  blower: "front",
  rack: null,
  hydraulics: "side",
};

/** The ones a real car would have come first. */
const SHINES = [
  ...FINISH_IDS.filter((id) => FINISH_IDS.indexOf(id) >= 6),
  ...FINISH_IDS.slice(0, 6),
];
const SPOILERS = [
  "none",
  ...BACK_IDS.filter((id) => BACK_IDS.indexOf(id) > BACK_IDS.indexOf("tail")),
  ...BACK_IDS.slice(1, BACK_IDS.indexOf("tail") + 1),
] as typeof BACK_IDS extends readonly (infer T)[] ? T[] : never;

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
  /** One she hasn't got: what to say about it, and off to where it is. */
  onLocked: (words: string) => void;
  onGo: (place: FarId) => void;
  onLand: (to: PlaceId) => void;
  onLook: (look: Partial<CarLook>) => void;
  onTune: (tune: Partial<Tune>) => void;
  /** What the car is instead of a car, if anything. */
  wonk: WonkId | null;
  onWonk: (id: WonkId | null) => void;
  /** Something somebody would really build; or anything at all. */
  onDice: (isCrazy: boolean) => void;
  /** A finger on the floor turns her round, two bring her nearer. */
  onSpin: (across: number, up: number) => void;
  onZoom: (by: number) => void;
  /** The part being changed. */
  onEye: (part: LookedAt) => void;
  onKeep: (slot: number) => void;
  onWear: (look: CarLook) => void;
  pictureOf: (look: CarLook) => string;
  onClose: () => void;
}

/** Beside the car on a wide screen, under it on a tall one. All of it free. */
export default function Garage({
  progress,
  onCar,
  onLocked,
  onGo,
  onLand,
  onLook,
  onTune,
  onDice,
  wonk,
  onWonk,
  onSpin,
  onZoom,
  onEye,
  onKeep,
  onWear,
  pictureOf,
  onClose,
}: GarageProps) {
  const [tab, setTab] = useState("car");
  /** The page each tab was left on. */
  const [subs, setSubs] = useState<Readonly<Record<string, string>>>({});
  const sub = subs[tab] ?? SUBS[tab]?.[0][0] ?? "";
  const list = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const eye = useRef(onEye);
  useEffect(() => {
    eye.current = onEye;
  });
  useEffect(() => {
    eye.current(EYE_ON[sub] ?? null);
    list.current?.scrollTo({ top: 0 });
  }, [sub]);
  const look = lookNow(progress);
  const pick = <K extends keyof CarLook>(key: K, value: CarLook[K]) =>
    onLook({ [key]: value } as Partial<CarLook>);

  const colorAt = (key: "a" | "b" | "c" | "rimColor") =>
    key === "a" || key === "b" ? look[key] : shopAt(look, key);
  const paints = (key: "a" | "b" | "c" | "rimColor", name: string) => (
    <>
      <Head>{name}</Head>
      <ul className="grid grid-cols-6 gap-2 min-[420px]:grid-cols-8 sm:grid-cols-12 landscape:grid-cols-6 lg:landscape:grid-cols-8">
        {COLOR_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-label={COLORS[id].name}
              aria-pressed={colorAt(key) === id}
              data-testid={`${key}-${id}`}
              onClick={() => pick(key, id)}
              ref={swatch(id)}
              className={`aspect-square w-full touch-manipulation rounded-full border-4 border-[#12343b] active:scale-90 ${colorAt(key) === id ? "outline outline-[5px] outline-[#f2571a]" : ""} ${FOCUS}`}
            />
          </li>
        ))}
      </ul>
    </>
  );
  /** A page of pictures for one part of the look. */
  const bits = <
    K extends
      | "nose"
      | "roof"
      | "back"
      | "who"
      | "wheels"
      | "rim"
      | "tyre"
      | "exhaust"
      | "stripe",
  >(
    key: K,
    ids: readonly Required<CarLook>[K][],
    nameOf: (id: Required<CarLook>[K]) => string,
    at = look[key],
    more: Partial<CarLook> = {}
  ) => (
    <Tiles>
      {ids.map((id) => (
        <li key={id}>
          <Tile
            isOn={at === id}
            name={nameOf(id)}
            src={id === "none" ? undefined : bitPicture(key, id)}
            onClick={() => onLook({ ...more, [key]: id })}
            testId={`${key}-${id}`}
          >
            <span className={`${DISPLAY} text-4xl`}>×</span>
          </Tile>
        </li>
      ))}
    </Tiles>
  );

  const isRimmed = shopAt(look, "rim") !== "none";
  /** On with a tap, and off with another: as many as you like. */
  const kit = (id: KitId) => (
    <li key={id}>
      <Tile
        isOn={hasKit(look, id)}
        name={KITS[id]}
        src={bitPicture("kit", id)}
        onClick={() => {
          onEye(KIT_EYE[id]);
          pick("kit", flipKit(look, id));
        }}
        testId={`kit-${id}`}
      />
    </li>
  );

  return (
    <>
      <div
        data-testid="turntable"
        aria-hidden="true"
        className="absolute inset-0 z-10 touch-none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerMove={(e) => {
          const all = fingers.current;
          const f = all.get(e.pointerId);
          if (!f) return;
          const now = { x: e.clientX, y: e.clientY };
          const other = Array.from(all).find(([id]) => id !== e.pointerId)?.[1];
          if (other) {
            // Two of them: nearer, or further off.
            const was = Math.hypot(f.x - other.x, f.y - other.y);
            const is = Math.hypot(now.x - other.x, now.y - other.y);
            onZoom(was / Math.max(1, is));
          } else onSpin((now.x - f.x) * 0.012, (now.y - f.y) * 0.006);
          all.set(e.pointerId, now);
        }}
        onPointerUp={(e) => fingers.current.delete(e.pointerId)}
        onPointerCancel={(e) => fingers.current.delete(e.pointerId)}
        onWheel={(e) => onZoom(Math.exp(e.deltaY * 0.0015))}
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
            className={`${DISPLAY} min-w-0 flex-1 leading-[0.95] text-[#d8430c] ${CARS[progress.car].name.split(" ").some((w) => w.length > 8) ? "text-[1.15rem]" : "text-3xl"} sm:text-4xl short:text-2xl`}
          >
            {CARS[progress.car].name}
          </h2>
          {(
            [
              ["dice", "Mix!", "Mix: a build that goes together", Dices, false],
              ["crazy", "Crazy!", "Crazy: anything at all", Sparkles, true],
            ] as const
          ).map(([id, name, label, Icon, isCrazy]) => (
            <button
              key={id}
              type="button"
              data-testid={id}
              aria-label={label}
              onClick={() => onDice(isCrazy)}
              className={`flex min-h-14 min-w-16 shrink-0 touch-manipulation flex-col items-center justify-center rounded-2xl border-4 border-[#12343b] px-1.5 text-[0.95rem] leading-none font-extrabold shadow-[0_4px_0_#12343b] active:translate-y-1 active:shadow-none sm:flex-row sm:gap-1.5 sm:px-3 sm:text-xl landscape:flex-col landscape:px-1.5 landscape:text-[0.95rem] ${isCrazy ? "bg-[#ef4c8b] text-white" : "bg-[#ffb52e]"} ${FOCUS}`}
            >
              <Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
              {name}
            </button>
          ))}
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
              onClick={() => setTab(id)}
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
          {SUBS[tab] && (
            <Subs
              names={SUBS[tab]}
              at={sub}
              onPick={(id) => setSubs({ ...subs, [tab]: id })}
            />
          )}
          {sub === "cars" && (
            <>
              <Steps
                name="How big"
                names={SIZE_NAMES}
                at={look.size}
                onPick={(i) => pick("size", i)}
                testId="size"
              />
              <EarnedShelf
                progress={progress}
                onCar={onCar}
                onLocked={onLocked}
                onGo={onGo}
              />
              <PrizeShelf
                progress={progress}
                onCar={onCar}
                onLocked={onLocked}
                onLand={onLand}
              />
              {(
                [
                  ["New", NEW_CARS],
                  ["Real", REAL_CARS.filter((id) => !NEW_CARS.includes(id))],
                  ["Silly", SILLY_CARS.filter((id) => !NEW_CARS.includes(id))],
                ] as const
              ).map(([shelf, ids]) => (
                <div key={shelf} className="mt-4">
                  <Head>{shelf}</Head>
                  <Tiles>
                    {ids.map((id) => (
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
              ))}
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
          {sub === "builds" && (
            <Builds
              builds={buildsOf(progress, progress.car)}
              pictureOf={pictureOf}
              onKeep={onKeep}
              onWear={onWear}
            />
          )}
          {sub === "color" && (
            <>
              {paints("a", "Paint")}
              {paints("b", "And the other bits")}
            </>
          )}
          {sub === "shine" && (
            <Tiles>
              {SHINES.map((id) => (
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
          )}
          {sub === "stripe" && (
            <>
              {bits(
                "stripe",
                STRIPE_IDS,
                (id) => STRIPES[id],
                shopAt(look, "stripe")
              )}
              <div className="mt-4">{paints("c", "Stripe colour")}</div>
            </>
          )}
          {sub === "pattern" && (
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
          )}
          {sub === "number" && (
            <>
              <NumberPad
                n={shopAt(look, "number")}
                onPick={(n) => pick("number", n)}
              />
              <Head>Number plate</Head>
              <Plates
                at={shopAt(look, "plate")}
                onPick={(id) => pick("plate", id)}
              />
            </>
          )}
          {sub === "rims" && (
            <>
              {bits(
                "rim",
                RIM_IDS.slice(1),
                (id) => RIMS[id],
                shopAt(look, "rim")
              )}
              <div className="mt-4">{paints("rimColor", "Rim colour")}</div>
            </>
          )}
          {sub === "tyres" && (
            <>
              <Steps
                name="How wide"
                names={WIDTH_NAMES}
                at={shopAt(look, "width")}
                onPick={(i) => pick("width", i)}
                testId="width"
              />
              <div className="mt-3">
                {bits(
                  "tyre",
                  TYRE_IDS,
                  (id) => TYRES[id],
                  isRimmed ? shopAt(look, "tyre") : undefined,
                  // A tyre has to go on something.
                  isRimmed ? {} : { rim: "five" }
                )}
              </div>
            </>
          )}
          {sub === "height" && (
            <>
              <Head>How high it sits</Head>
              <Steps
                name="How high it sits"
                names={RIDE_NAMES}
                at={shopAt(look, "ride")}
                onPick={(i) => pick("ride", i)}
                testId="ride"
              />
              <Head>How big the wheels are</Head>
              <Steps
                name="How big are the wheels"
                names={WHEEL_SIZE_NAMES}
                at={look.wheelSize}
                onPick={(i) => pick("wheelSize", i)}
                testId="wheel-size"
              />
              <div className="mt-4">
                <Tiles>{kit("hydraulics")}</Tiles>
              </div>
            </>
          )}
          {sub === "wacky" &&
            bits(
              "wheels",
              WHEEL_IDS.filter((id) => !SAME_AS_RIMS.has(id)),
              (id) => WHEELS[id],
              isRimmed ? undefined : look.wheels,
              { rim: "none" }
            )}
          {sub === "body" && <Tiles>{KIT_IDS.map(kit)}</Tiles>}
          {sub === "back" && bits("back", SPOILERS, (id) => BACKS[id])}
          {sub === "pipes" &&
            bits(
              "exhaust",
              EXHAUST_IDS,
              (id) => EXHAUSTS[id],
              shopAt(look, "exhaust")
            )}
          {sub === "nose" && bits("nose", NOSE_IDS, (id) => NOSES[id])}
          {sub === "roof" && bits("roof", ROOFS, roofName)}
          {sub === "neon" && (
            <Lights
              ids={LIGHT_IDS}
              of={(id) => LIGHTS[id]}
              at={shopAt(look, "neon")}
              none="Off"
              testId="neon"
              onPick={(id) => pick("neon", id)}
            />
          )}
          {sub === "lamps" && (
            <Lights
              ids={LIGHT_IDS}
              of={(id) => LIGHTS[id]}
              at={shopAt(look, "lamps")}
              none="Its own"
              testId="lamps"
              onPick={(id) => pick("lamps", id)}
            />
          )}
          {sub === "glass" && (
            <Lights
              ids={TINT_IDS}
              of={(id) => TINTS[id]}
              at={shopAt(look, "tint")}
              none="Its own"
              testId="tint"
              onPick={(id) => pick("tint", id)}
            />
          )}
          {tab === "driver" && bits("who", WHO_IDS, (id) => WHOS[id])}
          {sub === "trail" && (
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
          {sub === "horn" && (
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
