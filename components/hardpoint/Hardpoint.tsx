"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import UpdatePill from "@/components/update/UpdatePill";
import { randomSeed } from "@/lib/hardpoint/battle/rng";
import type { BattleState } from "@/lib/hardpoint/battle/types";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { HARDPOINT_VERSION } from "@/lib/hardpoint/version";
import Battle from "./battle/Battle";
import { hpDisplay } from "./fonts";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
  HANGAR_BG,
} from "./styles";

/** Nothing to save yet: a battle is short and starts fresh. */
const NO_SAVE = () => {};

export default function Hardpoint() {
  const { isUpdateReady, update } = useGameUpdate("hardpoint", {
    saveNow: NO_SAVE,
  });
  /** The battle's seed, or null on the title screen. */
  const [seed, setSeed] = useState<number | null>(null);
  const stateRef = useRef<BattleState | null>(null);

  useEffect(
    () =>
      createTestHooks("__hardpoint", {
        getState: () => stateRef.current,
        /** Starts (or restarts) a battle from a fixed seed. */
        setSeed: (next: number) => setSeed(next),
      }),
    []
  );

  const handleState = useCallback((state: BattleState) => {
    stateRef.current = state;
  }, []);

  if (seed !== null) {
    return (
      <GameShell
        className={`${hpDisplay.variable} ${HANGAR_BG}`}
        testId="hardpoint-root"
      >
        <Battle
          key={seed}
          seed={seed}
          onPlayAgain={() => setSeed(randomSeed())}
          onTitle={() => {
            stateRef.current = null;
            setSeed(null);
          }}
          onState={handleState}
        />
        {isUpdateReady && (
          <UpdatePill
            onUpdate={update}
            testId="hardpoint-update"
            label="New orders arrived — tap to update"
            buttonClassName={`${AMBER_BUTTON} pointer-events-auto min-h-12 px-5 text-base font-bold`}
          />
        )}
      </GameShell>
    );
  }

  return (
    <GameShell
      className={`${hpDisplay.variable} ${HANGAR_BG}`}
      testId="hardpoint-root"
    >
      {/* safe-area-ok: decorative lanes behind everything, nothing touchable */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex justify-center gap-[12%] opacity-[0.07]"
      >
        <div className="w-[12%] bg-[#7dd3fc]" />
        <div className="w-[12%] bg-[#7dd3fc]" />
        <div className="w-[12%] bg-[#7dd3fc]" />
      </div>
      <main
        className={`relative flex h-full flex-col items-center justify-center gap-6 text-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="hp-bob relative w-56 sm:w-72">
          <Image
            src="/hardpoint-icons/icon-512-v1.png"
            alt=""
            width={512}
            height={512}
            priority
            className="rounded-[22%] shadow-[0_24px_60px_rgba(0,0,0,.55)] ring-2 ring-[#d97706]/60"
          />
          <div
            aria-hidden="true"
            className="hp-flash pointer-events-none absolute inset-0 rounded-[22%] bg-[radial-gradient(circle_at_70%_55%,rgba(255,193,69,.55),transparent_55%)]"
          />
        </div>
        <div className="hp-rise [animation-delay:150ms]">
          <h1
            className={`${DISPLAY} text-5xl font-black tracking-[0.06em] text-[#ffc145] drop-shadow-[0_3px_0_#7c4204] sm:text-6xl`}
          >
            HARDPOINT
          </h1>
          <p className="mt-2 text-lg font-semibold text-[#7dd3fc]">
            Three lanes. Cloaked mechs. Topple their Command Walker.
          </p>
        </div>
        <div className="hp-rise flex flex-col items-center gap-3 [animation-delay:300ms]">
          <button
            type="button"
            data-testid="hp-deploy"
            onClick={() => setSeed(randomSeed())}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-8 text-xl font-bold`}
          >
            Deploy
          </button>
        </div>
        <Link
          href="/hardpoint/versions"
          className="hp-rise text-sm font-semibold text-[#ffc145] underline decoration-[#d97706] underline-offset-4 [animation-delay:450ms]"
        >
          What&apos;s new · v{HARDPOINT_VERSION}
        </Link>
      </main>
      {isUpdateReady && (
        <UpdatePill
          onUpdate={update}
          testId="hardpoint-update"
          label="New orders arrived — tap to update"
          buttonClassName={`${AMBER_BUTTON} pointer-events-auto min-h-12 px-5 text-base font-bold`}
        />
      )}
    </GameShell>
  );
}
