"use client";

import { useCallback, useEffect, useState } from "react";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  clockWords,
  failureWords,
  plural,
  whenWords,
} from "@/lib/quiz/client/parentWords";
import { DISPLAY } from "../look";
import {
  CARD,
  DANGER_BUTTON,
  LINE,
  MAIN_BUTTON,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import { isStray, swap } from "./stray";
import { ErrorLine, Heading, Pending, Told } from "./ui";
import { useAct } from "./useAct";
import { useLoad } from "./useLoad";

interface Code {
  digits: string;
  until: number;
  /** The iPads there were, to see a new one arrive. */
  before: string[];
}

const MINUTE = 60_000;
const CODE_LASTS_MS = 10 * MINUTE;
const LOOK_EVERY_MS = 5_000;

/** By this phone's clock, even when that isn't the function's. */
const endsAt = (expiresAt: number, now: number) => {
  const left = expiresAt - now;
  return left > 0 && left <= CODE_LASTS_MS ? expiresAt : now + CODE_LASTS_MS;
};

export default function Devices({ api }: { api: ParentApi }) {
  const { value, failure, again, set } = useLoad(
    useCallback(() => api.devices(), [api])
  );
  const [code, setCode] = useState<Code | null>(null);
  const [now, setNow] = useState(Date.now);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [told, setTold] = useState<string | null>(null);
  const { act, isBusy } = useAct();
  const devices = value?.devices;
  const isLive = code !== null && now < code.until;

  useEffect(() => {
    if (!code || !isLive) return;
    let isGone = false;
    const timer = setInterval(async () => {
      setNow(Date.now());
      if (document.visibilityState !== "visible") return;
      const reply = await api.devices();
      if (isGone || !reply.ok) return;
      set(reply.value);
      if (reply.value.devices.some(({ id }) => !code.before.includes(id))) {
        setCode(null);
        setTold("Paired. That iPad can play now.");
      }
    }, LOOK_EVERY_MS);
    return () => {
      isGone = true;
      clearInterval(timer);
    };
  }, [api, code, isLive, set]);

  if (!devices) return <Pending failure={failure} onAgain={again} />;

  const getCode = async () => {
    setTold(null);
    setTrouble(null);
    const reply = await act(() => api.pairCode());
    if (!reply) return;
    if (!reply.ok) return setTrouble(failureWords(reply));
    const { code: digits, expiresAt } = reply.value;
    const at = Date.now();
    setNow(at);
    setCode({
      digits,
      until: endsAt(expiresAt, at),
      before: devices.map(({ id }) => id),
    });
  };
  const minutes = code
    ? Math.max(1, Math.ceil((code.until - now) / MINUTE))
    : 0;

  return (
    <section className="space-y-3">
      <Heading>iPads</Heading>
      {told && <Told>{told}</Told>}
      {code && isLive ? (
        <div className={`${CARD} px-4 py-6 text-center`}>
          <p>
            On the iPad, open <span className="font-bold">Dunno</span> and type
          </p>
          <p
            aria-label={code.digits.split("").join(" ")}
            className={`${DISPLAY} my-3 flex justify-center gap-[0.35em] text-[clamp(3.4rem,18vw,6rem)] leading-none font-extrabold tabular-nums`}
          >
            <span>{code.digits.slice(0, 3)}</span>
            <span>{code.digits.slice(3)}</span>
          </p>
          <p className="font-semibold">
            {plural(minutes, "minute")} left, until {clockWords(code.until)}
          </p>
          <p className={`mt-1 text-[0.95rem] text-balance ${SOFT}`}>
            It works once. This page tells you when it has.
          </p>
        </div>
      ) : (
        <div className={`${CARD} space-y-3 p-4`}>
          <p>
            {code
              ? "That code has run out."
              : "An iPad needs six numbers from you, once. After that it can play rounds and nothing else."}
          </p>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void getCode()}
            className={MAIN_BUTTON}
          >
            {isBusy ? "Getting it…" : code ? "Get a new code" : "Pair an iPad"}
          </button>
        </div>
      )}
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      {devices.length === 0 ? (
        <p className={SOFT}>No iPad is paired yet.</p>
      ) : (
        <ul className={`${CARD} px-4`}>
          {devices.map((device) => (
            <li
              key={device.id}
              className={`border-t py-2 first:border-t-0 ${LINE}`}
            >
              <PairedIpad
                pairedAt={device.pairedAt}
                now={now}
                onUnpair={() => api.unpair(device.id)}
                onDone={() => {
                  setTold(
                    "Unpaired. That iPad can't play until you pair it again."
                  );
                  void again();
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PairedIpad({
  pairedAt,
  now,
  onUnpair,
  onDone,
}: {
  pairedAt: number;
  now: number;
  onUnpair: () => ReturnType<ParentApi["unpair"]>;
  onDone: () => void;
}) {
  const [isSure, setIsSure] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const { act, isBusy } = useAct();
  const which = `the iPad paired ${whenWords(pairedAt, now)}`;
  return (
    <div className="space-y-2">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <p>Paired {whenWords(pairedAt, now)}</p>
        {!isSure && (
          <button
            type="button"
            aria-label={`Unpair ${which}`}
            onClick={() => swap(() => setIsSure(true))}
            className={TEXT_BUTTON}
          >
            Unpair
          </button>
        )}
      </div>
      {isSure && (
        <>
          <p className={SOFT}>
            It stops working at once, even in the middle of a round. Nothing the
            children did is lost.
          </p>
          <div className="flex flex-wrap gap-3 pb-1">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => swap(() => setIsSure(false))}
              className={SIDE_BUTTON}
            >
              Keep it
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={async () => {
                if (isStray()) return;
                const reply = await act(onUnpair);
                if (reply?.ok) onDone();
                else if (reply) setTrouble(failureWords(reply));
              }}
              className={DANGER_BUTTON}
            >
              {isBusy ? "Unpairing…" : "Unpair it"}
            </button>
          </div>
        </>
      )}
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
    </div>
  );
}
