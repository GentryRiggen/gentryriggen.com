import type { ReactNode } from "react";
import Panel from "./Panel";

interface SaysProps {
  className?: string;
  children: ReactNode;
}

/** What Dunno says: a card with nothing else on it. */
export default function Says({ className = "", children }: SaysProps) {
  return (
    <div className={`dunno-grow relative isolate text-dunno-ink ${className}`}>
      <Panel />
      {children}
    </div>
  );
}
