"use client";

import { useCallback, useState } from "react";
import GameMenuButton from "./GameMenuButton";
import GameMenuPanel from "./GameMenuPanel";
import type { GameMenuPanelProps } from "./types";

interface GameMenuProps extends Omit<GameMenuPanelProps, "onClose"> {
  /** Placement of the button. */
  className?: string;
}

/** The menu's button and the menu, for a game that has nothing to add. */
export default function GameMenu({ className, ...panel }: GameMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  return (
    <>
      <GameMenuButton
        look={panel.look}
        onOpen={() => setIsOpen(true)}
        className={className}
      />
      {isOpen && <GameMenuPanel {...panel} onClose={close} />}
    </>
  );
}
