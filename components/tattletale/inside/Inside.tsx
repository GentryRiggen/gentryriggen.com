"use client";

import { useState, useSyncExternalStore } from "react";
import { SoloSeek } from "./engine/play";
import HideRound from "./HideRound";
import SeekRound from "./SeekRound";

const newSeek = () =>
  new SoloSeek({ room: "plain", seed: Math.floor(Math.random() * 2 ** 31) });

function Seeking() {
  const [round, setRound] = useState(() => ({ n: 0, play: newSeek() }));
  return (
    <SeekRound
      key={round.n}
      play={round.play}
      onAgain={() => setRound({ n: round.n + 1, play: newSeek() })}
    />
  );
}

const never = () => () => undefined;

/** You hide and Gran seeks; with `?seek` on the address it is your turn. */
export default function Inside() {
  const isSeek = useSyncExternalStore(
    never,
    () => new URLSearchParams(location.search).has("seek"),
    () => false
  );
  return isSeek ? <Seeking /> : <HideRound />;
}
