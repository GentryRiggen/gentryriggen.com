"use client";

import { useState } from "react";
import { DISPLAY, Mark, Plate, Push, Round } from "./kit";

/** Starts the valley again; asks first, with one small plate. */
export default function PutBack({ onYes }: { onYes: () => void }) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <div className="relative">
      <Round
        label="Put it back"
        testId="put-back"
        onClick={() => setIsAsking(!isAsking)}
        className="size-13 sm:size-14 short:size-13"
      >
        <Mark is="again" />
      </Round>
      {isAsking && (
        <div className="fg-rise absolute top-full left-0 z-20 mt-2">
          <Plate className="flex w-max flex-col items-center gap-3 p-4">
            <p className={`${DISPLAY} text-3xl leading-none`}>
              Put it all back?
            </p>
            <div className="flex gap-3">
              <Push
                tone="brass"
                testId="put-back-yes"
                isFirst
                onClick={() => {
                  setIsAsking(false);
                  onYes();
                }}
              >
                Yes
              </Push>
              <Push testId="put-back-no" onClick={() => setIsAsking(false)}>
                No
              </Push>
            </div>
          </Plate>
        </div>
      )}
    </div>
  );
}
