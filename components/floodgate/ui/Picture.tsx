"use client";

import { useState, type ReactNode } from "react";

interface PictureProps {
  src: string;
  className?: string;
  /** Shown until the picture is there, and if it never comes. */
  children?: ReactNode;
}

/** A picture that may not have been taken yet. */
export default function Picture({
  src,
  className = "",
  children,
}: PictureProps) {
  const [state, setState] = useState<"waiting" | "here" | "none">("waiting");
  return (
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
}
