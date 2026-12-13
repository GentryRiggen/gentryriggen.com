"use client";

import Image from "next/image";
import Link from "next/link";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import UpdatePill from "@/components/update/UpdatePill";
import { BROADSIDE_VERSION } from "@/lib/broadside/version";
import { bsDisplay } from "./fonts";
import {
  BRASS_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
  SEA_BG,
} from "./styles";

/** Nothing to save yet: the title screen has no state. */
const NO_SAVE = () => {};

export default function Broadside() {
  const { isUpdateReady, update } = useGameUpdate("broadside", {
    saveNow: NO_SAVE,
  });

  return (
    <GameShell
      className={`${bsDisplay.variable} ${SEA_BG}`}
      testId="broadside-root"
    >
      {/* safe-area-ok: decorative lanes behind everything, nothing touchable */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex justify-center gap-[12%] opacity-[0.07]"
      >
        <div className="w-[12%] bg-[#9cc7ef]" />
        <div className="w-[12%] bg-[#9cc7ef]" />
        <div className="w-[12%] bg-[#9cc7ef]" />
      </div>
      <main
        className={`relative flex h-full flex-col items-center justify-center gap-6 text-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="bs-bob relative w-56 sm:w-72">
          <Image
            src="/broadside-icons/icon-512-v1.png"
            alt=""
            width={512}
            height={512}
            priority
            className="rounded-[22%] shadow-[0_24px_60px_rgba(0,0,0,.55)] ring-2 ring-[#c8922f]/60"
          />
          <div
            aria-hidden="true"
            className="bs-flash pointer-events-none absolute inset-0 rounded-[22%] bg-[radial-gradient(circle_at_70%_55%,rgba(255,214,90,.55),transparent_55%)]"
          />
        </div>
        <div className="bs-rise [animation-delay:150ms]">
          <h1
            className={`${DISPLAY} text-5xl font-black tracking-[0.08em] text-[#f6d77a] drop-shadow-[0_3px_0_#6e4a12] sm:text-6xl`}
          >
            BROADSIDE
          </h1>
          <p className="mt-2 text-lg font-semibold text-[#9cc7ef]">
            Three lanes. A hidden fleet. Sink their flagship.
          </p>
        </div>
        <div className="bs-rise flex flex-col items-center gap-3 [animation-delay:300ms]">
          <button
            type="button"
            disabled
            className={`${BRASS_BUTTON} ${DISPLAY} min-h-14 px-8 text-xl font-bold disabled:cursor-not-allowed disabled:opacity-60`}
          >
            Set sail
          </button>
          <p className="text-sm text-[#f3e6c4]/70">
            The first battle docks in the next release.
          </p>
        </div>
        <Link
          href="/broadside/versions"
          className="bs-rise text-sm font-semibold text-[#f6d77a] underline decoration-[#c8922f] underline-offset-4 [animation-delay:450ms]"
        >
          What&apos;s new · v{BROADSIDE_VERSION}
        </Link>
      </main>
      {isUpdateReady && (
        <UpdatePill
          onUpdate={update}
          testId="broadside-update"
          label="New orders arrived — tap to update"
          buttonClassName={`${BRASS_BUTTON} pointer-events-auto min-h-12 px-5 text-base font-bold`}
        />
      )}
    </GameShell>
  );
}
