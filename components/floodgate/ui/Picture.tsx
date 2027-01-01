"use client";

import { useState, type ReactNode } from "react";

interface PictureProps {
  src: string;
  className?: string;
  /** Shown until the picture is there, and if it never comes. */
  children?: ReactNode;
  /** Drawn on it, and not before it is there; or if it never comes. */
  over?: ReactNode;
}

/** A picture that may not have been taken yet. */
export default function Picture({
  src,
  className = "",
  children,
  over,
}: PictureProps) {
  const [state, setState] = useState<"waiting" | "here" | "none">("waiting");
  const picture = (
    <span className={`relative block overflow-hidden ${className}`}>
      {state !== "here" && children}
      {state !== "none" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          // It may be here before the page wakes up, and then never "load".
          ref={(img) => {
            if (img?.complete && state === "waiting")
              setState(img.naturalWidth > 0 ? "here" : "none");
          }}
          src={src}
          alt=""
          draggable={false}
          onLoad={() => setState("here")}
          onError={() => setState("none")}
          className={`absolute inset-0 size-full object-cover ${state === "here" ? "" : "opacity-0"}`}
        />
      )}
    </span>
  );
  if (over === undefined) return picture;
  return (
    <span className="relative block">
      {picture}
      {state !== "waiting" && over}
    </span>
  );
}
