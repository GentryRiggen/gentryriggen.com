"use client";

import { Menu } from "lucide-react";
import type { GameMenuLook } from "./types";

interface GameMenuButtonProps {
  look: GameMenuLook;
  onOpen: () => void;
  /** Placement only: the look brings the colours, the button its size. */
  className?: string;
  testId?: string;
}

/** The menu's button: the same three lines, last at the top right, always. */
export default function GameMenuButton({
  look,
  onOpen,
  className = "",
  testId = "game-menu-open",
}: GameMenuButtonProps) {
  return (
    <button
      type="button"
      aria-label="Menu"
      title="Menu"
      aria-haspopup="dialog"
      data-testid={testId}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      className={`grid shrink-0 cursor-pointer touch-manipulation place-items-center ${look.trigger} ${look.focus} ${className}`}
    >
      <Menu aria-hidden="true" className="size-1/2" />
    </button>
  );
}
