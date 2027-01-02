import { useEffect, useRef, useState } from "react";
import type { TattleSound } from "./audio/tattleSound";
import { told } from "./options";
import { type Side, SIDES } from "./ui/fronts";

const FIRST_MS = 2600;
const LEAST_MS = 1900;
const LOOK_MS = 150;
const TOLD = "front";

/**
 * The first time here, once nobody has touched anything for a moment, the
 * storyteller says what each of the three does, and it lights up. A touch
 * ends it. Nothing can be heard before the first touch of a visit, so until
 * then it is only shown, and comes again.
 */
export function useTour(sound: TattleSound, isOn: boolean): Side | null {
  const [lit, setLit] = useState<Side | null>(null);
  const isHeard = useRef(false);
  useEffect(() => {
    if (!isOn || told.get().includes(TOLD)) return;
    let timer = 0;
    const stop = () => {
      window.clearTimeout(timer);
      setLit(null);
    };
    const tell = (i: number) => {
      const side = SIDES[i];
      if (!side) {
        setLit(null);
        if (isHeard.current) told.set([...told.get(), TOLD]);
        return;
      }
      setLit(side.id);
      sound.say(side.said, true);
      const since = Date.now();
      const look = () => {
        const isDone = Date.now() - since > LEAST_MS && !sound.isSpeaking;
        if (isDone) tell(i + 1);
        else timer = window.setTimeout(look, LOOK_MS);
      };
      look();
    };
    const begin = () => {
      stop();
      timer = window.setTimeout(() => tell(0), FIRST_MS);
    };
    const touched = () => {
      isHeard.current = true;
      if (!told.get().includes(TOLD)) begin();
    };
    begin();
    window.addEventListener("pointerdown", touched);
    window.addEventListener("keydown", touched);
    return () => {
      stop();
      window.removeEventListener("pointerdown", touched);
      window.removeEventListener("keydown", touched);
    };
  }, [isOn, sound]);
  return lit;
}
