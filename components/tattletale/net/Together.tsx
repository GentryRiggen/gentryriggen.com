"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import GameShell from "@/components/game-kit/GameShell";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { MeetingPlace, setMeetingServer } from "@/lib/tattletale/net/meet";
import { Together as Table } from "@/lib/tattletale/net/together";
import { TOY, type ToyView } from "@/lib/tattletale/net/toy";
import type { PlayerId } from "@/lib/tattletale/net/types";
import { tattleDisplay, tattleText } from "../fonts";
import { FOCUS, GLOW } from "../ui/style";
import { Front, Joining, Lobby, Making, Waiting } from "./Meeting";
import Night from "./Night";
import { Hands } from "./toy/hands";

// The rooms are heavy, and the first screen mustn't wait for them.
const loadRound = () => import("./toy/ToyRound");
const ToyRound = dynamic(loadRound, { ssr: false });

interface WakeLock {
  release(): Promise<void>;
}

/** A hider only watches: without this the iPad would fall asleep. */
function useAwake(isOn: boolean): void {
  useEffect(() => {
    const { wakeLock } = navigator as unknown as {
      wakeLock?: { request(type: "screen"): Promise<WakeLock> };
    };
    if (!isOn || !wakeLock) return;
    let lock: WakeLock | null = null;
    let isOff = false;
    const ask = () => {
      if (document.visibilityState !== "visible") return;
      wakeLock
        .request("screen")
        .then((l) => {
          if (isOff) void l.release();
          else lock = l;
        })
        // Low on battery, or not allowed: then it sleeps as it always does.
        .catch(() => {});
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      isOff = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release().catch(() => {});
    };
  }, [isOn]);
}

/** Playing together: from two hats on a wire to a round, and back. */
export default function Together() {
  const [table] = useState(() => new Table(TOY));
  const [hands] = useState(() => new Hands());
  const now = useSyncExternalStore(
    table.subscribe,
    table.snapshot,
    table.snapshot
  );
  const [frames] = useState(() => new Set<(view: ToyView) => void>());
  const { where, room, me, left, isMakerAway } = now;
  const isIn = room !== null;
  useAwake(isIn);

  useEffect(() => {
    table.resume();
    const off = createTestHooks("__together", {
      table,
      hands,
      setMeetingServer,
      MeetingPlace,
      resume: () => table.resume(),
    });
    return () => {
      off();
      table.goingAway();
    };
  }, [table, hands]);

  // One clock for all of it: the wires need it before there is a room to draw.
  useEffect(() => {
    if (!isIn) return;
    void loadRound();
    let raf = 0;
    let was = performance.now();
    const tick = (at: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.max(0, at - was) / 1000;
      was = at;
      table.frame(dt, hands.take);
      const { view } = table;
      if (view) for (const draw of frames) draw(view);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isIn, table, hands, frames]);

  useVisibilityPause({
    onHidden: () => {
      hands.let();
      table.sleep(true);
    },
    onVisible: () => table.sleep(false),
  });
  useEffect(() => {
    const bye = () => table.goingAway();
    window.addEventListener("pagehide", bye);
    return () => window.removeEventListener("pagehide", bye);
  }, [table]);

  const isPlaying =
    room !== null && room.stage !== "lobby" && where.at !== "making";
  const seek = (p: PlayerId) => table.seek(p);
  const start = () => table.start();
  const isMaker = me === 0;
  const isBack = where.at === "back";
  // Whoever is missing, as it looks from here.
  const missing: readonly PlayerId[] = isBack
    ? // A page loaded again doesn't know its own hat yet.
      room
      ? [me]
      : []
    : isMakerAway
      ? [0]
      : (room?.missing ?? []).filter((p) => p !== me);
  return (
    <GameShell
      testId="together"
      className={`bg-[#0b1638] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <Night isDim={where.at === "joining"} isLow={where.at === "front"} />
      {where.at === "front" && (
        <Front
          trouble={where.trouble}
          onMake={() => void table.make()}
          onJoin={() => table.join()}
        />
      )}
      {where.at === "making" && room && (
        <Making
          number={where.number}
          isUp={where.isUp}
          room={room}
          onSeeker={seek}
          onStart={start}
        />
      )}
      {where.at === "joining" && (
        <Joining
          isLooking={where.isLooking}
          trouble={where.trouble}
          onFind={(number) => void table.find(number)}
        />
      )}
      {(where.at === "in" || isBack) && room?.stage === "lobby" && (
        <Lobby
          room={room}
          me={me}
          left={left}
          onStart={isMaker ? start : undefined}
          onSeeker={isMaker ? seek : undefined}
        />
      )}
      {isPlaying && (
        <ToyRound
          hands={hands}
          room={room}
          me={me}
          frames={frames}
          onAgain={start}
          onHome={() => table.leave()}
        />
      )}
      {(isBack || (isIn && missing.length > 0 && where.at !== "making")) && (
        <Waiting
          missing={missing}
          isUs={isBack}
          onStop={() => table.stopWaiting()}
        />
      )}
      {where.at !== "front" && (
        <button
          type="button"
          data-testid="out"
          aria-label="Go home"
          onClick={() => table.leave()}
          className={`absolute top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] flex size-13 cursor-pointer touch-manipulation items-center justify-center text-[#fbf0d9] transition-[scale] active:scale-90 motion-reduce:transition-none short:size-11 ${GLOW} ${FOCUS}`}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="w-8 fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}
    </GameShell>
  );
}
