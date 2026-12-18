import type { CardFaction } from "@/lib/hardpoint/battle/types";

/**
 * Every faction colour the UI uses, in one place (0.66.0, the Reset): each
 * faction's colour is light, never paint: seams, numbers, thin lines and
 * the one primary button, over smoked glass. Full class strings only: the
 * Tailwind scanner has to find them as written.
 *
 * Brass warm gold, the Rattlers signal coral-red, the Quiet violet,
 * Overwatch cyan (lighter where it is text), neutral a soft white.
 */
export interface FactionStyle {
  /** Bright text on the dark board. */
  text: string;
  /** The accent second colour (emblem detail, small marks). */
  accent: string;
  /** A border in the faction colour. */
  border: string;
  /** A dark fill in the faction colour. */
  bg: string;
  /** A focus or selection ring. */
  ring: string;
  /** A header band, top to bottom. */
  header: string;
  /** A chip: border, fill and text together. */
  chip: string;
  /** A card frame's tint: a thin coloured border. */
  frame: string;
  /** A face-down card's back: fill and border. */
  back: string;
  /** A solid band of the faction colour (a card face's header stripe). */
  stripe: string;
}

export const FACTION_STYLE: Readonly<Record<CardFaction, FactionStyle>> = {
  brass: {
    text: "text-[#f2c14e]",
    accent: "text-[#f2c14e]",
    border: "border-[#f2c14e]/60",
    bg: "bg-[#141100]",
    ring: "ring-[#f2c14e]",
    header: "bg-transparent",
    chip: "border-[#f2c14e]/60 bg-[#0a1017]/70 text-[#f2c14e]",
    frame: "border-[#f2c14e]/80",
    back: "border-[#f2c14e]/60 bg-[#0b1118]",
    stripe: "bg-[#f2c14e]",
  },
  rattlers: {
    text: "text-[#ff7a6b]",
    accent: "text-[#ff7a6b]",
    border: "border-[#ff4d3d]/60",
    bg: "bg-[#160600]",
    ring: "ring-[#ff4d3d]",
    header: "bg-transparent",
    chip: "border-[#ff4d3d]/60 bg-[#0a1017]/70 text-[#ff7a6b]",
    frame: "border-[#ff4d3d]/80",
    back: "border-[#ff4d3d]/60 bg-[#0b1118]",
    stripe: "bg-[#ff4d3d]",
  },
  quiet: {
    text: "text-[#b9a3ff]",
    accent: "text-[#b9a3ff]",
    border: "border-[#9b7bff]/60",
    bg: "bg-[#00140d]",
    ring: "ring-[#9b7bff]",
    header: "bg-transparent",
    chip: "border-[#9b7bff]/60 bg-[#0a1017]/70 text-[#b9a3ff]",
    frame: "border-[#9b7bff]/80",
    back: "border-[#9b7bff]/60 bg-[#0b1118]",
    stripe: "bg-[#9b7bff]",
  },
  overwatch: {
    text: "text-[#7fe6ff]",
    accent: "text-[#7fe6ff]",
    border: "border-[#3fd8ff]/60",
    bg: "bg-[#020a18]",
    ring: "ring-[#3fd8ff]",
    header: "bg-transparent",
    chip: "border-[#3fd8ff]/60 bg-[#0a1017]/70 text-[#7fe6ff]",
    frame: "border-[#3fd8ff]/80",
    back: "border-[#3fd8ff]/60 bg-[#0b1118]",
    stripe: "bg-[#3fd8ff]",
  },
  neutral: {
    text: "text-[#e8eef6]",
    accent: "text-[#e8eef6]",
    border: "border-[#e8eef6]/60",
    bg: "bg-[#0b0d11]",
    ring: "ring-[#e8eef6]",
    header: "bg-transparent",
    chip: "border-[#e8eef6]/60 bg-[#0a1017]/70 text-[#e8eef6]",
    frame: "border-[#e8eef6]/80",
    back: "border-[#e8eef6]/60 bg-[#0b1118]",
    stripe: "bg-[#e8eef6]",
  },
};

/** A faction's style; a side with no faction (an old battle) is neutral. */
export function factionStyle(faction: CardFaction | null): FactionStyle {
  return FACTION_STYLE[faction ?? "neutral"];
}

/**
 * A faction's card: the frame, the header band, the art window and the
 * back (0.14.0 art pass). Every card face, back and art tile reads these,
 * so a faction's look is retuned here.
 */
export interface FactionCardStyle {
  /** The card's body under the header. */
  body: string;
  /**
   * The faction frame: the card's own border colour, unless a trim from
   * the faction tree sets `--hp-trim` (0.17.0).
   */
  frame: string;
  /** The header band behind the cost, name and pattern. */
  header: string;
  /** A thin rule under the header (a brass line, a hazard stripe...). */
  rule: string;
  /** The name's colour on the header band. */
  name: string;
  /** The art window's backdrop. */
  window: string;
  /** The faint pattern laid over the art window. */
  texture: string;
  /** The emblem watermark behind the art. */
  watermark: string;
  /** Stat plates (cost, attack, hull): fill and border. */
  plate: string;
  /** A face-down card: its field. */
  back: string;
  /** A face-down card: the pattern over the field. */
  backPattern: string;
  /** A face-down card: its inner border. */
  backBorder: string;
}

export const FACTION_CARD: Readonly<Record<CardFaction, FactionCardStyle>> = {
  brass: {
    body: "bg-[#0b1118]",
    frame: "border-[var(--hp-trim,#f2c14e)]",
    header: "bg-transparent",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-[#0b1118]",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-[#0b1118]",
    backPattern: "",
    backBorder: "border-[#f2c14e]/40",
  },
  rattlers: {
    body: "bg-[#0b1118]",
    frame: "border-[var(--hp-trim,#ff4d3d)]",
    header: "bg-transparent",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-[#0b1118]",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-[#0b1118]",
    backPattern: "",
    backBorder: "border-[#ff4d3d]/40",
  },
  quiet: {
    body: "bg-[#0b1118]",
    frame: "border-[var(--hp-trim,#9b7bff)]",
    header: "bg-transparent",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-[#0b1118]",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-[#0b1118]",
    backPattern: "",
    backBorder: "border-[#9b7bff]/40",
  },
  overwatch: {
    body: "bg-[#0b1118]",
    frame: "border-[var(--hp-trim,#3fd8ff)]",
    header: "bg-transparent",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-[#0b1118]",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-[#0b1118]",
    backPattern: "",
    backBorder: "border-[#3fd8ff]/40",
  },
  neutral: {
    body: "bg-[#0b1118]",
    frame: "border-[var(--hp-trim,#e8eef6)]",
    header: "bg-transparent",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-[#0b1118]",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-[#0b1118]",
    backPattern: "",
    backBorder: "border-[#e8eef6]/40",
  },
};

/** A faction's card look; a side with no faction is neutral. */
export function factionCard(faction: CardFaction | null): FactionCardStyle {
  return FACTION_CARD[faction ?? "neutral"];
}

/**
 * Whose card it is, kept apart from the faction frame: a bright outer ring
 * (amber yours, crimson theirs) past a dark gap, so a mirror match still
 * reads at a glance. Cards outside a battle (the deck builder) have none.
 */
export const OWNER_RING = {
  player: "ring-1 ring-white ring-offset-1 ring-offset-[#0b1118]",
  enemy: "ring-1 ring-[#ff5a4e] ring-offset-1 ring-offset-[#0b1118]",
} as const;

/**
 * The Arsenal's mark: a unique card has a solid neon rim and ribbon in its
 * faction's colour. Static on purpose: nothing pulses or glows.
 */
export interface FactionFoilStyle {
  /** The rim and the header rule: a metal gradient. */
  rim: string;
  /** The sheen across the art window. */
  sheen: string;
  /** The ARSENAL ribbon: a lighter run of the same metal. */
  ribbon: string;
  /** The ribbon's lettering: dark ink that reads on its metal. */
  ribbonText: string;
}

export const FACTION_FOIL: Readonly<Record<CardFaction, FactionFoilStyle>> = {
  brass: {
    rim: "bg-[#f2c14e]",
    sheen: "",
    ribbon: "bg-[#f2c14e]",
    ribbonText: "text-black",
  },
  rattlers: {
    rim: "bg-[#ff4d3d]",
    sheen: "",
    ribbon: "bg-[#ff4d3d]",
    ribbonText: "text-black",
  },
  quiet: {
    rim: "bg-[#9b7bff]",
    sheen: "",
    ribbon: "bg-[#9b7bff]",
    ribbonText: "text-black",
  },
  overwatch: {
    rim: "bg-[#3fd8ff]",
    sheen: "",
    ribbon: "bg-[#3fd8ff]",
    ribbonText: "text-white",
  },
  neutral: {
    rim: "bg-[#e8eef6]",
    sheen: "",
    ribbon: "bg-[#e8eef6]",
    ribbonText: "text-black",
  },
};

/** Sets `--hp-neon`, your faction's one colour, for everything inside. */
export const NEON_VAR: Readonly<Record<CardFaction, string>> = {
  brass: "[--hp-neon:#f2c14e]",
  rattlers: "[--hp-neon:#ff4d3d]",
  quiet: "[--hp-neon:#9b7bff]",
  overwatch: "[--hp-neon:#3fd8ff]",
  neutral: "[--hp-neon:#e8eef6]",
};

/**
 * A side's neon in battle (0.28.0): like `NEON_VAR`, with the lighter blue
 * Overwatch needs where it is text. Read them with `NEON_TEXT` and
 * `NEON_FILL`.
 */
export const SIDE_NEON: Readonly<Record<CardFaction, string>> = {
  brass: "[--hp-neon:#f2c14e] [--hp-neon-text:#f2c14e]",
  rattlers: "[--hp-neon:#ff4d3d] [--hp-neon-text:#ff4d3d]",
  quiet: "[--hp-neon:#9b7bff] [--hp-neon-text:#9b7bff]",
  overwatch: "[--hp-neon:#3fd8ff] [--hp-neon-text:#7fe6ff]",
  neutral: "[--hp-neon:#e8eef6] [--hp-neon-text:#e8eef6]",
};

/** Text in the neon of the side it belongs to. */
export const NEON_TEXT = "text-[var(--hp-neon-text,var(--hp-neon,#f2c14e))]";

/** A fill in the neon of the side it belongs to. */
export const NEON_FILL = "bg-[var(--hp-neon,#f2c14e)]";
