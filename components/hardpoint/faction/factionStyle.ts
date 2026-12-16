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
    text: "text-[#e4ff1a]",
    accent: "text-[#e4ff1a]",
    border: "border-[#e4ff1a]/60",
    bg: "bg-[#141100]",
    ring: "ring-[#e4ff1a]",
    header: "bg-black",
    chip: "border-[#e4ff1a]/60 bg-black text-[#e4ff1a]",
    frame: "border-[#e4ff1a]/80",
    back: "border-[#e4ff1a]/60 bg-black",
    stripe: "bg-[#e4ff1a]",
  },
  rattlers: {
    text: "text-[#ff5cb3]",
    accent: "text-[#ff5cb3]",
    border: "border-[#ff2e9f]/60",
    bg: "bg-[#160600]",
    ring: "ring-[#ff2e9f]",
    header: "bg-black",
    chip: "border-[#ff2e9f]/60 bg-black text-[#ff5cb3]",
    frame: "border-[#ff2e9f]/80",
    back: "border-[#ff2e9f]/60 bg-black",
    stripe: "bg-[#ff2e9f]",
  },
  quiet: {
    text: "text-[#b48aff]",
    accent: "text-[#b48aff]",
    border: "border-[#9b5cff]/60",
    bg: "bg-[#00140d]",
    ring: "ring-[#9b5cff]",
    header: "bg-black",
    chip: "border-[#9b5cff]/60 bg-black text-[#b48aff]",
    frame: "border-[#9b5cff]/80",
    back: "border-[#9b5cff]/60 bg-black",
    stripe: "bg-[#9b5cff]",
  },
  overwatch: {
    text: "text-[#5cecff]",
    accent: "text-[#5cecff]",
    border: "border-[#12e2ff]/60",
    bg: "bg-[#020a18]",
    ring: "ring-[#12e2ff]",
    header: "bg-black",
    chip: "border-[#12e2ff]/60 bg-black text-[#5cecff]",
    frame: "border-[#12e2ff]/80",
    back: "border-[#12e2ff]/60 bg-black",
    stripe: "bg-[#12e2ff]",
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
    frame: "border-[var(--hp-trim,#e4ff1a)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#e4ff1a]/40",
  },
  rattlers: {
    body: "bg-black",
    frame: "border-[var(--hp-trim,#ff2e9f)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#ff2e9f]/40",
  },
  quiet: {
    body: "bg-black",
    frame: "border-[var(--hp-trim,#9b5cff)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#9b5cff]/40",
  },
  overwatch: {
    body: "bg-black",
    frame: "border-[var(--hp-trim,#12e2ff)]",
    header: "bg-black",
    rule: "bg-transparent",
    name: "text-white",
    window: "bg-black",
    texture: "",
    watermark: "text-transparent",
    plate: "border-transparent bg-transparent",
    back: "bg-black",
    backPattern: "",
    backBorder: "border-[#12e2ff]/40",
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
  enemy: "ring-1 ring-[#ff3b1f] ring-offset-1 ring-offset-black",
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
    rim: "bg-[#e4ff1a]",
    sheen: "",
    ribbon: "bg-[#e4ff1a]",
    ribbonText: "text-black",
  },
  rattlers: {
    rim: "bg-[#ff2e9f]",
    sheen: "",
    ribbon: "bg-[#ff2e9f]",
    ribbonText: "text-black",
  },
  quiet: {
    rim: "bg-[#9b5cff]",
    sheen: "",
    ribbon: "bg-[#9b5cff]",
    ribbonText: "text-black",
  },
  overwatch: {
    rim: "bg-[#12e2ff]",
    sheen: "",
    ribbon: "bg-[#12e2ff]",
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
  brass: "[--hp-neon:#e4ff1a]",
  rattlers: "[--hp-neon:#ff2e9f]",
  quiet: "[--hp-neon:#9b5cff]",
  overwatch: "[--hp-neon:#12e2ff]",
  neutral: "[--hp-neon:#dfe6f2]",
};

/**
 * A side's neon in battle (0.28.0): like `NEON_VAR`, with the lighter blue
 * Overwatch needs where it is text. Read them with `NEON_TEXT` and
 * `NEON_FILL`.
 */
export const SIDE_NEON: Readonly<Record<CardFaction, string>> = {
  brass: "[--hp-neon:#e4ff1a] [--hp-neon-text:#e4ff1a]",
  rattlers: "[--hp-neon:#ff2e9f] [--hp-neon-text:#ff2e9f]",
  quiet: "[--hp-neon:#9b5cff] [--hp-neon-text:#9b5cff]",
  overwatch: "[--hp-neon:#12e2ff] [--hp-neon-text:#5cecff]",
  neutral: "[--hp-neon:#dfe6f2] [--hp-neon-text:#dfe6f2]",
};

/** Text in the neon of the side it belongs to. */
export const NEON_TEXT = "text-[var(--hp-neon-text,var(--hp-neon,#e4ff1a))]";

/** A fill in the neon of the side it belongs to. */
export const NEON_FILL = "bg-[var(--hp-neon,#e4ff1a)]";
