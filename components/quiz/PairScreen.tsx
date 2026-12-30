"use client";

import { useCallback, useEffect, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { QuizApi } from "@/lib/quiz/client/api";
import { QUIZ_NAME } from "@/lib/quiz/name";
import Dunno from "./Dunno";
import Heading from "./Heading";
import { BackIcon } from "./icons";
import Drawn from "./ink/Drawn";
import { DISPLAY, READING, SLAB } from "./look";

interface PairScreenProps {
  api: Pick<QuizApi, "pair">;
  /** It was paired once, and isn't any more. */
  wasPaired: boolean;
  onPaired: (deviceKey: string) => void;
}

const LENGTH = 6;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

type Trouble = "wrong_code" | "too_many_tries" | "offline" | "other";

const TROUBLE: Record<Trouble, string> = {
  wrong_code: "That’s not it. Check the numbers, or ask for new ones.",
  too_many_tries: "Lots of tries just now. Give it a minute, then try again.",
  offline: "No internet yet. Check the Wi-Fi, then type the numbers again.",
  other: "Something went wrong on my side. Try the numbers again.",
};

/** Six numbers from the grown-up's phone, once. */
export default function PairScreen({
  api,
  wasPaired,
  onPaired,
}: PairScreenProps) {
  const [code, setCode] = useState("");
  const [isTrying, setIsTrying] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);

  const attempt = useCallback(
    async (whole: string) => {
      setIsTrying(true);
      const reply = await api.pair(whole);
      setIsTrying(false);
      if (reply.ok) return onPaired(reply.value.deviceKey);
      setCode("");
      const { why } = reply;
      setTrouble(
        why === "wrong_code" || why === "too_many_tries" || why === "offline"
          ? why
          : "other"
      );
    },
    [api, onPaired]
  );

  const press = useCallback(
    (key: string) => {
      if (isTrying) return;
      if (key === "back") return setCode(code.slice(0, -1));
      const next = (code + key).slice(0, LENGTH);
      setCode(next);
      setTrouble(null);
      if (next.length === LENGTH) void attempt(next);
    },
    [attempt, code, isTrying]
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) press(event.key);
      else if (event.key === "Backspace") press("back");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  return (
    <div
      className={`flex h-full flex-col overflow-y-auto lg:flex-row lg:items-center lg:justify-center lg:gap-20 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mx-auto mt-auto flex max-w-md flex-col items-center text-center lg:m-0">
        <Dunno
          pose={isTrying ? "think" : trouble ? "shrug" : "idle"}
          className="w-24 sm:w-44"
        />
        <Heading
          className={`${DISPLAY} mt-4 text-4xl font-extrabold text-dunno-line sm:text-5xl`}
        >
          Hi. I&rsquo;m {QUIZ_NAME}.
        </Heading>
        <p
          role="status"
          className={`${READING} mt-3 min-h-[4.5rem] text-xl text-dunno-line sm:text-2xl`}
        >
          {isTrying
            ? "Checking…"
            : trouble
              ? TROUBLE[trouble]
              : wasPaired
                ? "This iPad needs new numbers. Ask your grown-up for six of them."
                : "Ask your grown-up for the six numbers on their phone."}
        </p>
      </div>
      <div className="mx-auto mb-auto w-full max-w-sm lg:m-0">
        <div
          role="img"
          aria-label={`${code.length} of ${LENGTH} numbers typed`}
          className="my-4 flex justify-center gap-3"
        >
          {Array.from({ length: LENGTH }, (_, i) => (
            <span
              key={i}
              className={`${DISPLAY} relative isolate flex h-16 w-12 items-center justify-center text-4xl font-extrabold ${
                i < code.length ? "text-dunno-ink" : "text-dunno-line"
              }`}
            >
              <Drawn
                fill={
                  i < code.length
                    ? "fill-dunno-page"
                    : i === code.length
                      ? "fill-dunno-sun"
                      : "fill-none"
                }
                line={i <= code.length ? "whole" : "dotted"}
                corner={10}
                wobble={1.5}
              />
              {code[i] ?? ""}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {KEYS.map((key) =>
            key === "" ? (
              <span key="gap" />
            ) : (
              <button
                key={key}
                type="button"
                disabled={isTrying}
                onClick={() => press(key)}
                aria-label={key === "back" ? "Rub out" : key}
                className={`${SLAB} relative isolate flex h-16 items-center justify-center text-4xl font-extrabold sm:h-20 ${
                  key === "back" ? "text-dunno-line" : "text-dunno-ink"
                }`}
              >
                {key !== "back" && (
                  <Drawn fill="fill-dunno-page" pen={3.5} corner={20} />
                )}
                {key === "back" ? <BackIcon className="size-10" /> : key}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
