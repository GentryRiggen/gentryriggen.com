"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import UpdatePill from "@/components/update/UpdatePill";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { MeetingPlace, setMeetingServer } from "@/lib/tattletale/net/meet";
import { insideGame } from "@/lib/tattletale/net/inside";
import { nextSeeker } from "@/lib/tattletale/net/room";
import { Together as Table } from "@/lib/tattletale/net/together";
import type { PlayerId } from "@/lib/tattletale/net/types";
import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { tattleDisplay, tattleText } from "../fonts";
import Leave, { AskLeave } from "../ui/Leave";
import { Front, Joining, Loading, Lobby, Making, Waiting } from "./Meeting";
import { isAble } from "./able";
import { Broken, Cannot } from "./Cannot";
import Next from "./Next";
import Night from "./Night";
import { placeOf, roomIn, type TogetherPlace } from "./place";
import { Shared } from "./Shared";
import { tellingOf, useTelling } from "./useTelling";

// The room is heavy, and the first screen mustn't wait for it.
const loadRound = () => import("../inside/Round");
const Round = dynamic(loadRound, { ssr: false });
/** All of it, while they find each other: then Start is not a long wait. */
const fetchAhead = () => {
  void loadRound();
  void Promise.all([
    import("../rooms/real/assets"),
    import("../rooms/real/gran"),
  ]).then(([{ fetchRoom }, { GRAN }]) => fetchRoom(GRAN));
};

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

/** With nobody touching it and nothing new for so long, it may fall asleep. */
const IDLE_MS = 5 * 60_000;

/** Whether anybody is still there: a touch, or something new (`what`). */
function useBusy(what: string): boolean {
  const [idle, setIdle] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const touched = () => {
      clearTimeout(timer);
      setIdle(null);
      timer = setTimeout(() => setIdle(what), IDLE_MS);
    };
    timer = setTimeout(() => setIdle(what), IDLE_MS);
    window.addEventListener("pointerdown", touched);
    window.addEventListener("keydown", touched);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", touched);
      window.removeEventListener("keydown", touched);
    };
  }, [what]);
  return idle !== what;
}

const never = () => () => undefined;

const askedFor = () => new URLSearchParams(location.search).get("place");

interface TogetherProps {
  /** Where: else what `?place=` on the address says, else Gran's. Only the one
   * who makes the game chooses; the others are told. */
  place?: string;
}

/** Playing together, if this device can. */
export default function Together({ place }: TogetherProps) {
  const isOk = useSyncExternalStore(never, isAble, () => true);
  const asked = useSyncExternalStore(never, askedFor, () => null);
  const to = placeOf(place ?? asked);
  return isOk ? <Playing key={to} place={to} /> : <Cannot />;
}

/** From two hats on a wire to a round, and back. */
function Playing({ place }: { place: TogetherPlace }) {
  const [table] = useState(() => new Table(insideGame({}, roomIn(place))));
  const router = useRouter();
  const now = useSyncExternalStore(
    table.subscribe,
    table.snapshot,
    table.snapshot
  );
  /** This round, as the screens of it have it: another one for each. */
  const [shared, setShared] = useState<{ n: number; play: Shared } | null>(
    null
  );
  const playing = useRef<Shared | null>(null);
  const [isBroken, setIsBroken] = useState(false);
  const broke = useCallback(() => setIsBroken(true), []);
  const { where, room, me, left, isMakerAway, note } = now;
  /** In which round the way out was pressed: it asks once. */
  const [asked, setAsked] = useState<number | null>(null);
  const { isUpdateReady, update } = useGameUpdate("tattletale", {
    saveNow: () => {},
    version: TATTLETALE_VERSION,
  });
  const isIn = room !== null;
  const isBusy = useBusy(`${room?.stage} ${room?.round} ${where.at}`);
  useAwake(isIn && (isBusy || room.stage === "round"));

  useEffect(() => {
    table.resume();
    const off = createTestHooks("__together", {
      table,
      setMeetingServer,
      MeetingPlace,
      resume: () => table.resume(),
    });
    return () => {
      off();
      table.close();
    };
  }, [table]);

  // One clock for all of it: the wires need it before there is a room to draw.
  useEffect(() => {
    if (!isIn) return;
    fetchAhead();
    let raf = 0;
    let was = performance.now();
    const tick = (at: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.max(0, at - was) / 1000;
      was = at;
      table.frame(dt, () => playing.current?.take() ?? {});
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isIn, table]);

  useVisibilityPause({
    onHidden: () => table.sleep(true),
    onVisible: () => table.sleep(false),
  });
  useEffect(() => {
    // Perhaps only another app opened in front: nothing ends here.
    const going = () => table.going();
    window.addEventListener("pagehide", going);
    return () => window.removeEventListener("pagehide", going);
  }, [table]);

  const isPlaying =
    room !== null && room.stage !== "lobby" && where.at !== "making";
  // Once the maker has said how this one begins.
  if (isPlaying && table.view && shared?.n !== room.round)
    setShared({ n: room.round, play: new Shared(table) });
  if (!isPlaying && shared) setShared(null);
  if (!isPlaying && isBroken) setIsBroken(false);
  useEffect(() => {
    playing.current = shared?.play ?? null;
  }, [shared]);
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
  const isWaiting =
    isBack || (isIn && missing.length > 0 && room.stage !== "lobby");
  const isLoading =
    isPlaying &&
    !isWaiting &&
    room.stage === "round" &&
    room.loading.length > 0;
  // Going on without somebody is the maker's to say. The others may only give
  // up on the maker, or on their own way back.
  const mayStop = isMaker || isBack || isMakerAway;
  useTelling(tellingOf(now, isWaiting));

  const isMidRound = isPlaying && room.stage === "round";
  const isAsked = isMidRound && asked === room.round;
  const leave = () => {
    if (where.at === "front") {
      router.push("/tattletale");
      return;
    }
    if (isMidRound && !isBack && !isBroken) return setAsked(room.round);
    table.leave();
  };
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
          isNew={where.isNew}
          note={note}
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
          note={note}
          onNumber={() => void table.openAgain()}
          onStart={isMaker ? start : undefined}
          onSeeker={isMaker ? seek : undefined}
        />
      )}
      {isPlaying && shared && (
        <div
          data-testid="round"
          data-round={room.round}
          // safe-area-ok: the room runs to the edges
          className="absolute inset-0 bg-[#0c0f19] text-[#fbf0d9]"
        >
          <Round
            play={shared.play}
            onAgain={start}
            onBroken={broke}
            ending={
              <Next seeker={nextSeeker(room.players, room.seeker)} me={me} />
            }
          />
        </div>
      )}
      {isBroken && <Broken mayRetry={!isMaker} />}
      {isLoading && !isBroken && (
        <Loading
          players={room.loading}
          onStop={
            isMaker && room.loading.some((p) => p !== me)
              ? () => table.stopWaiting()
              : undefined
          }
        />
      )}
      {isWaiting && !isBroken && (
        <Waiting
          missing={missing}
          isUs={isBack}
          onStop={mayStop ? () => table.stopWaiting() : undefined}
        />
      )}
      <Leave onLeave={leave} />
      {isAsked && (
        <AskLeave
          onLeave={() => {
            setAsked(null);
            table.leave();
          }}
          onStay={() => setAsked(null)}
        />
      )}
      {/* Kept and only hidden in a game, so Later is for the visit. */}
      {isUpdateReady && (
        <UpdatePill
          onUpdate={update}
          className={
            where.at === "front"
              ? "pointer-events-none absolute inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 flex justify-center px-4"
              : "hidden"
          }
          accentClassName="bg-[#ffb64a] text-[#2c1a16] hover:bg-[#ffc56e] focus-visible:ring-amber-200"
        />
      )}
    </GameShell>
  );
}
