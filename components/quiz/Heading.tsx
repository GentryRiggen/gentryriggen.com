"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface HeadingProps {
  as?: "h1" | "h2";
  className: string;
  children: ReactNode;
}

/**
 * The heading of a screen that has just come up. It takes the focus, so that
 * VoiceOver goes on from here and not from a button that is gone.
 */
export default function Heading({
  as: Tag = "h1",
  className,
  children,
}: HeadingProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <Tag ref={heading} tabIndex={-1} className={`outline-none ${className}`}>
      {children}
    </Tag>
  );
}
