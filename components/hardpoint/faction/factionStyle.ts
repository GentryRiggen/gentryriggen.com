import type { CardFaction } from "@/lib/hardpoint/battle/types";

/**
 * Every faction colour the UI uses, in one place: one fluorescent each on
 * black (0.28.0, Blacklight). Full class strings only: the Tailwind scanner
 * has to find them as written.
 *
 * Brass electric yellow, the Rattlers hot orange, the Quiet mint, Overwatch
 * blue (lighter where it is text), neutral a cold white.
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
    text: "text-[#ffd400]",
    accent: "text-[#ffd400]",
    border: "border-[#ffd400]/60",
    bg: "bg-[#141100]",
    ring: "ring-[#ffd400]",
    header: "bg-black",
    chip: "border-[#ffd400]/60 bg-black text-[#ffd400]",
    frame: "border-[#ffd400]/80",
    back: "border-[#ffd400]/60 bg-black",
    stripe: "bg-[#ffd400]",
  },
  rattlers: {
    text: "text-[#ff6a35]",
    accent: "text-[#ff6a35]",
    border: "border-[#ff4a0a]/60",
    bg: "bg-[#160600]",
    ring: "ring-[#ff4a0a]",
    header: "bg-black",
    chip: "border-[#ff4a0a]/60 bg-black text-[#ff6a35]",
    frame: "border-[#ff4a0a]/80",
    back: "border-[#ff4a0a]/60 bg-black",
    stripe: "bg-[#ff4a0a]",
  },
  quiet: {
    text: "text-[#1dffb0]",
    accent: "text-[#1dffb0]",
    border: "border-[#1dffb0]/60",
    bg: "bg-[#00140d]",
    ring: "ring-[#1dffb0]",
    header: "bg-black",
    chip: "border-[#1dffb0]/60 bg-black text-[#1dffb0]",
    frame: "border-[#1dffb0]/80",
    back: "border-[#1dffb0]/60 bg-black",
    stripe: "bg-[#1dffb0]",
  },
  overwatch: {
    text: "text-[#6ea2ff]",
    accent: "text-[#6ea2ff]",
    border: "border-[#2f7bff]/60",
    bg: "bg-[#020a18]",
    ring: "ring-[#2f7bff]",
    header: "bg-black",
    chip: "border-[#2f7bff]/60 bg-black text-[#6ea2ff]",
    frame: "border-[#2f7bff]/80",
    back: "border-[#2f7bff]/60 bg-black",
    stripe: "bg-[#2f7bff]",
  },
  neutral: {
    text: "text-[#dfe6f2]",
    accent: "text-[#dfe6f2]",
    border: "border-[#dfe6f2]/60",
    bg: "bg-[#0b0d11]",
    ring: "ring-[#dfe6f2]",
    header: "bg-black",
    chip: "border-[#dfe6f2]/60 bg-black text-[#dfe6f2]",
    frame: "border-[#dfe6f2]/80",
    back: "border-[#dfe6f2]/60 bg-black",
    stripe: "bg-[#dfe6f2]",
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
    body: "bg-black",
    frame: "border-[var(--hp-trim,#ffd400)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#ffd400]/40",
  },
  rattlers: {
    body: "bg-black",
    frame: "border-[var(--hp-trim,#ff4a0a)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#ff4a0a]/40",
  },
  quiet: {
    body: "bg-black",
    frame: "border-[var(--hp-trim,#1dffb0)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#1dffb0]/40",
  },
  overwatch: {
    body: "bg-black",
    frame: "border-[var(--hp-trim,#2f7bff)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#2f7bff]/40",
  },
  neutral: {
    body: "bg-black",
    frame: "border-[var(--hp-trim,#dfe6f2)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#dfe6f2]/40",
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
  player: "ring-1 ring-white ring-offset-1 ring-offset-black",
  enemy: "ring-1 ring-[#ff1f5a] ring-offset-1 ring-offset-black",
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
    rim: "bg-[#ffd400]",
    sheen: "",
    ribbon: "bg-[#ffd400]",
    ribbonText: "text-black",
  },
  rattlers: {
    rim: "bg-[#ff4a0a]",
    sheen: "",
    ribbon: "bg-[#ff4a0a]",
    ribbonText: "text-black",
  },
  quiet: {
    rim: "bg-[#1dffb0]",
    sheen: "",
    ribbon: "bg-[#1dffb0]",
    ribbonText: "text-black",
  },
  overwatch: {
    rim: "bg-[#2f7bff]",
    sheen: "",
    ribbon: "bg-[#2f7bff]",
    ribbonText: "text-white",
  },
  neutral: {
    rim: "bg-[#dfe6f2]",
    sheen: "",
    ribbon: "bg-[#dfe6f2]",
    ribbonText: "text-black",
  },
};

/** Sets `--hp-neon`, your faction's one colour, for everything inside. */
export const NEON_VAR: Readonly<Record<CardFaction, string>> = {
  brass: "[--hp-neon:#ffd400]",
  rattlers: "[--hp-neon:#ff4a0a]",
  quiet: "[--hp-neon:#1dffb0]",
  overwatch: "[--hp-neon:#2f7bff]",
  neutral: "[--hp-neon:#dfe6f2]",
};

/**
 * A side's neon in battle (0.28.0): like `NEON_VAR`, with the lighter blue
 * Overwatch needs where it is text. Read them with `NEON_TEXT` and
 * `NEON_FILL`.
 */
export const SIDE_NEON: Readonly<Record<CardFaction, string>> = {
  brass: "[--hp-neon:#ffd400] [--hp-neon-text:#ffd400]",
  rattlers: "[--hp-neon:#ff4a0a] [--hp-neon-text:#ff4a0a]",
  quiet: "[--hp-neon:#1dffb0] [--hp-neon-text:#1dffb0]",
  overwatch: "[--hp-neon:#2f7bff] [--hp-neon-text:#6ea2ff]",
  neutral: "[--hp-neon:#dfe6f2] [--hp-neon-text:#dfe6f2]",
};

/** Text in the neon of the side it belongs to. */
export const NEON_TEXT = "text-[var(--hp-neon-text,var(--hp-neon,#ffd400))]";

/** A fill in the neon of the side it belongs to. */
export const NEON_FILL = "bg-[var(--hp-neon,#ffd400)]";
