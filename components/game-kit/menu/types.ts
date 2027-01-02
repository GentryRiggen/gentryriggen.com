import type { ComponentType, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { AccountGame } from "@/lib/account/games";

/**
 * How one game wears the shared menu. The menu's order, words, icons and
 * behaviour are the same in every game; everything here is the game's own.
 * Tailwind class strings only. Each slot sets its own colours, border,
 * corners and type; the menu brings the layout and the sizes.
 */
export interface GameMenuLook {
  /** The game's id in GAMES (its name, address and picture come from there). */
  slug: string;
  version: string;
  /** Font variables the look needs (the menu is drawn on the page's body). */
  fonts?: string;
  /** The ground: background, text colour and font (the drawer, What's new). */
  page: string;
  /** The drawer's own edge: border, shadow, corners. */
  panel: string;
  /** How the drawer arrives. */
  enter?: string;
  /** What is dimmed behind it. */
  backdrop: string;
  /** Over the bottom of the picture, fading into the drawer. */
  fade: string;
  /** The game's name on its picture. */
  title: string;
  /** A release's name on What's new. */
  release: string;
  /** The round (or not) button that opens the menu. */
  trigger: string;
  /** The close button, on the picture. */
  close: string;
  /** "Sound", "More games". */
  label: string;
  /** Around a set of rows. */
  group: string;
  /** One row (a switch, a link, a button). */
  row: string;
  /** The icon at the start of a row. */
  icon: string;
  /** Small print: a row's second line, the version. */
  small: string;
  /** The switch: the track on and off, and the knob on and off. */
  trackOn: string;
  trackOff: string;
  knobOn: string;
  knobOff: string;
  /** Another game's picture. */
  cover: string;
  /** The line at the bottom that leads home. */
  home: string;
  /** Wipes something: Start over. */
  danger?: string;
  /** Keyboard focus. */
  focus: string;
  /** A drawing of the game's own, at the edge of the picture. */
  ornament?: ReactNode;
}

export interface MenuSwitch {
  id: string;
  icon: LucideIcon;
  label: string;
  isOn: boolean;
  onToggle: () => void;
  testId?: string;
}

export interface MenuAction {
  id: string;
  /** Lucide's, or a sign of the game's own. */
  icon: ComponentType<{ className?: string }>;
  label: string;
  /** A second line. */
  detail?: string;
  /** At the end of the row ("v1.2.0"). */
  value?: string;
  onSelect: () => void;
  testId?: string;
}

export interface GameMenuPanelProps {
  look: GameMenuLook;
  /** Before everything else: the way out of a game that is on. */
  lead?: MenuAction;
  switches: readonly MenuSwitch[];
  /** Under the switches: a line that belongs with them. */
  soundNote?: ReactNode;
  /** Switches that aren't sound (Dark mode, Ghost plane). */
  options?: readonly MenuSwitch[];
  /** The site's account, for a game that has it. */
  account?: AccountGame;
  /** The game's own rows, between the account and What's new. */
  actions?: readonly MenuAction[];
  /** Opens What's new inside the game; without it, the Versions page. */
  onNews?: () => void;
  newsTestId?: string;
  /** Start over: the game asks first. */
  danger?: MenuAction;
  /** Anything else of the game's, above More games. */
  children?: ReactNode;
  /** The drawer's test id; the close button's is `${testId}-close`. */
  testId?: string;
  onClose: () => void;
}
