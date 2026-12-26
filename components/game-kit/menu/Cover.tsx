"use client";

import { useState } from "react";
import { coverUrl } from "@/lib/game-kit/covers";

interface CoverProps {
  slug: string;
  className: string;
  isEager?: boolean;
}

/** A game's clean picture; offline without it, just its colour. */
export default function Cover({
  slug,
  className,
  isEager = false,
}: CoverProps) {
  const [isMissing, setIsMissing] = useState(false);
  if (isMissing)
    return <span aria-hidden="true" className={`block ${className}`} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={coverUrl(slug)}
      alt=""
      draggable={false}
      loading={isEager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setIsMissing(true)}
      className={className}
    />
  );
}
