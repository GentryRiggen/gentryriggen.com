import type { CardFaction } from "@/lib/hardpoint/battle/types";

/**
 * Every faction colour the UI uses, in one place (0.14.0), so the art pass
 * can retune a faction by editing one entry. Full class strings only: the
 * Tailwind scanner has to find them as written.
 *
 * - Brass Legion: deep oxblood with brass-gold.
 * - Red Rattlers: rust red and orange on black, with chrome.
 * - The Quiet: near-black slate with a cold teal.
 * - Overwatch: cool grey and white, signal blue, an amber spark.
 * - Neutral: plain gunmetal.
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
    text: "text-[#e8c872]",
    accent: "text-[#a32638]",
    border: "border-[#c9a24a]/70",
    bg: "bg-[#2a0f14]",
    ring: "ring-[#c9a24a]",
    header: "bg-gradient-to-b from-[#5a1822] to-[#2a0b10]",
    chip: "border-[#c9a24a]/70 bg-[#2a0f14] text-[#e8c872]",
    frame: "border-[#c9a24a]/80",
    back: "border-[#c9a24a]/60 bg-gradient-to-br from-[#4a1219] to-[#1f080c]",
    stripe: "bg-gradient-to-r from-[#7a1d2a] via-[#c9a24a] to-[#7a1d2a]",
  },
  rattlers: {
    text: "text-[#fdba74]",
    accent: "text-[#d1d5db]",
    border: "border-[#ea580c]/70",
    bg: "bg-[#1c0d06]",
    ring: "ring-[#ea580c]",
    header: "bg-gradient-to-b from-[#7c2d12] to-[#1c0a04]",
    chip: "border-[#ea580c]/70 bg-[#1c0d06] text-[#fdba74]",
    frame: "border-[#ea580c]/80",
    back: "border-[#ea580c]/60 bg-gradient-to-br from-[#5c2009] to-[#120703]",
    stripe: "bg-gradient-to-r from-[#1c0d06] via-[#ea580c] to-[#1c0d06]",
  },
  quiet: {
    text: "text-[#5eead4]",
    accent: "text-[#94a3b8]",
    border: "border-[#2dd4bf]/50",
    bg: "bg-[#0a1214]",
    ring: "ring-[#2dd4bf]",
    header: "bg-gradient-to-b from-[#16262a] to-[#070b0d]",
    chip: "border-[#2dd4bf]/50 bg-[#0a1214] text-[#5eead4]",
    frame: "border-[#2dd4bf]/60",
    back: "border-[#2dd4bf]/40 bg-gradient-to-br from-[#14211f] to-[#05080a]",
    stripe: "bg-gradient-to-r from-[#0a1214] via-[#2dd4bf] to-[#0a1214]",
  },
  overwatch: {
    text: "text-[#dbeafe]",
    accent: "text-[#fbbf24]",
    border: "border-[#60a5fa]/70",
    bg: "bg-[#0f1a2b]",
    ring: "ring-[#60a5fa]",
    header: "bg-gradient-to-b from-[#1e3a5f] to-[#0b1220]",
    chip: "border-[#60a5fa]/70 bg-[#0f1a2b] text-[#dbeafe]",
    frame: "border-[#60a5fa]/80",
    back: "border-[#60a5fa]/60 bg-gradient-to-br from-[#1f3352] to-[#080e18]",
    stripe: "bg-gradient-to-r from-[#e2e8f0] via-[#3b82f6] to-[#e2e8f0]",
  },
  neutral: {
    text: "text-[#cbd5e1]",
    accent: "text-[#94a3b8]",
    border: "border-[#94a3b8]/60",
    bg: "bg-[#1a232d]",
    ring: "ring-[#94a3b8]",
    header: "bg-gradient-to-b from-[#334155] to-[#151c24]",
    chip: "border-[#94a3b8]/60 bg-[#1a232d] text-[#cbd5e1]",
    frame: "border-[#94a3b8]/60",
    back: "border-[#475569] bg-gradient-to-br from-[#283543] to-[#0f151c]",
    stripe: "bg-[#64748b]",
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
    body: "bg-gradient-to-b from-[#3f1118] to-[#1d080c]",
    frame: "border-[var(--hp-trim,#b8913f)]",
    header:
      "bg-gradient-to-b from-[#7a2230] via-[#5a1621] to-[#3d0e16] border-b border-[#c9a24a]/80",
    rule: "bg-gradient-to-r from-transparent via-[#e8c872]/70 to-transparent",
    name: "text-[#f3e2ad]",
    window:
      "bg-[radial-gradient(ellipse_at_50%_42%,#3d1820_0%,#1c0a0e_58%,#0e0507_100%)]",
    texture:
      "bg-[repeating-linear-gradient(90deg,transparent_0_11px,rgba(232,200,114,.045)_11px_12px)]",
    watermark: "text-[#c9a24a]/[.1]",
    plate: "border-[#c9a24a]/70 bg-[#1a070b]/90",
    back: "bg-[radial-gradient(ellipse_at_50%_45%,#6b1a27_0%,#3a0d15_55%,#1d060a_100%)]",
    backPattern:
      "bg-[repeating-linear-gradient(45deg,transparent_0_7px,rgba(201,162,74,.14)_7px_8px),repeating-linear-gradient(-45deg,transparent_0_7px,rgba(201,162,74,.14)_7px_8px)]",
    backBorder: "border-[#c9a24a]/80",
  },
  rattlers: {
    body: "bg-gradient-to-b from-[#24120b] to-[#0e0806]",
    frame: "border-[var(--hp-trim,#c2410c)]",
    header: "bg-gradient-to-b from-[#2a1d17] to-[#120c09]",
    rule: "bg-[repeating-linear-gradient(135deg,#ea580c_0_4px,#120c09_4px_8px)]",
    name: "text-[#fdba74]",
    window:
      "bg-[radial-gradient(ellipse_at_50%_45%,#33241d_0%,#17100c_58%,#0a0706_100%)]",
    texture: "bg-[linear-gradient(to_top,rgba(234,88,12,.14),transparent_34%)]",
    watermark: "text-[#ea580c]/[.07]",
    plate: "border-[#ea580c]/70 bg-[#120a06]/90",
    back: "bg-[linear-gradient(160deg,#3a1a0d_0%,#1a0d07_55%,#0c0604_100%)]",
    backPattern:
      "bg-[repeating-linear-gradient(100deg,transparent_0_3px,rgba(255,237,213,.03)_3px_4px)]",
    backBorder: "border-[#ea580c]/80",
  },
  quiet: {
    body: "bg-gradient-to-b from-[#1a2327] to-[#0a0e10]",
    frame: "border-[var(--hp-trim,#2a363c)]",
    header: "bg-gradient-to-b from-[#1d282d] to-[#121a1e]",
    rule: "bg-gradient-to-r from-[#2dd4bf] via-[#2dd4bf]/50 to-transparent",
    name: "text-[#d5ebe7]",
    window:
      "bg-[radial-gradient(ellipse_at_50%_42%,#2a3a40_0%,#141c20_60%,#0a0e10_100%)]",
    texture:
      "bg-[repeating-linear-gradient(0deg,transparent_0_2px,rgba(94,234,212,.045)_2px_3px)]",
    watermark: "text-[#5eead4]/[.09]",
    plate: "border-[#2dd4bf]/45 bg-[#0a0f11]/90",
    back: "bg-[linear-gradient(170deg,#1f2a2f_0%,#11181b_55%,#080b0d_100%)]",
    backPattern:
      "bg-[repeating-linear-gradient(0deg,transparent_0_2px,rgba(94,234,212,.06)_2px_3px)]",
    backBorder: "border-[#2dd4bf]/50",
  },
  overwatch: {
    body: "bg-gradient-to-b from-[#1c2a3b] to-[#0b131d]",
    frame: "border-[var(--hp-trim,#8fa3b8)]",
    header:
      "bg-gradient-to-b from-[#3a4d63] to-[#1c2838] border-b-2 border-[#3b82f6]",
    rule: "bg-[linear-gradient(90deg,#f59e0b_0_22%,transparent_22%)]",
    name: "text-[#e6eef7]",
    window:
      "bg-[radial-gradient(ellipse_at_50%_45%,#24405f_0%,#132235_60%,#0a121c_100%)]",
    texture:
      "bg-[linear-gradient(rgba(147,197,253,.07)_1px,transparent_1px),linear-gradient(90deg,rgba(147,197,253,.07)_1px,transparent_1px)] bg-[size:8px_8px]",
    watermark: "text-[#93c5fd]/[.1]",
    plate: "border-[#93c5fd]/60 bg-[#0a1320]/90",
    back: "bg-[radial-gradient(circle_at_50%_45%,#20385a_0%,#12213a_50%,#080f1a_100%)]",
    backPattern:
      "bg-[linear-gradient(rgba(147,197,253,.1)_1px,transparent_1px),linear-gradient(90deg,rgba(147,197,253,.1)_1px,transparent_1px)] bg-[size:10px_10px] bg-center",
    backBorder: "border-[#c3cfdb]/80",
  },
  neutral: {
    body: "bg-gradient-to-b from-[#262e37] to-[#11161b]",
    frame: "border-[var(--hp-trim,#5d6976)]",
    header: "bg-gradient-to-b from-[#46515d] to-[#2a323b]",
    rule: "bg-[#0b0f14]/70",
    name: "text-[#e2e8f0]",
    window:
      "bg-[radial-gradient(ellipse_at_50%_42%,#3a4550_0%,#1c232a_62%,#11161b_100%)]",
    texture:
      "bg-[repeating-linear-gradient(135deg,transparent_0_9px,rgba(226,232,240,.03)_9px_10px)]",
    watermark: "text-[#cbd5e1]/[.08]",
    plate: "border-[#94a3b8]/50 bg-[#0d1116]/90",
    back: "bg-[linear-gradient(160deg,#2f3a45_0%,#1a2129_60%,#0e1318_100%)]",
    backPattern:
      "bg-[repeating-linear-gradient(45deg,transparent_0_9px,rgba(226,232,240,.05)_9px_10px)]",
    backBorder: "border-[#64748b]",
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
  player: "ring-2 ring-[#f59e0b] ring-offset-1 ring-offset-[#0b0f14]",
  enemy: "ring-2 ring-[#e11d48] ring-offset-1 ring-offset-[#0b0f14]",
} as const;

/**
 * The Arsenal's foil (0.22.0): a unique card wears a thin static rim of
 * its faction's metal inside the frame, the same metal for the rule under
 * the header, a faint diagonal sheen in the art window and, since 0.22.3,
 * an ARSENAL ribbon under the header (it replaced a small star that didn't
 * read on a phone). Brass gold, Rattlers chrome and red, the Quiet pale
 * teal, Overwatch cyan and white. Static on purpose: nothing pulses or
 * glows.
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
    rim: "bg-[linear-gradient(135deg,#6b4a14_0%,#f6e3a1_18%,#b8913f_36%,#fff4cf_54%,#8a6424_74%,#e8c872_100%)]",
    sheen:
      "bg-[linear-gradient(115deg,transparent_32%,rgba(246,227,161,.08)_46%,transparent_60%)]",
    ribbon:
      "bg-[linear-gradient(90deg,#a47b2c_0%,#e8c872_22%,#fff1c4_50%,#e8c872_78%,#a47b2c_100%)]",
    ribbonText: "text-[#2a1405]",
  },
  rattlers: {
    rim: "bg-[linear-gradient(135deg,#7f1d1d_0%,#e5e7eb_18%,#6b7280_34%,#f8fafc_50%,#dc2626_70%,#d1d5db_100%)]",
    sheen:
      "bg-[linear-gradient(115deg,transparent_32%,rgba(241,245,249,.07)_46%,transparent_60%)]",
    ribbon:
      "bg-[linear-gradient(90deg,#b91c1c_0%,#d1d5db_16%,#f8fafc_50%,#d1d5db_84%,#b91c1c_100%)]",
    ribbonText: "text-[#450a0a]",
  },
  quiet: {
    rim: "bg-[linear-gradient(135deg,#134e4a_0%,#ccfbf1_20%,#2dd4bf_38%,#f0fdfa_55%,#115e59_76%,#99f6e4_100%)]",
    sheen:
      "bg-[linear-gradient(115deg,transparent_32%,rgba(204,251,241,.06)_46%,transparent_60%)]",
    ribbon:
      "bg-[linear-gradient(90deg,#14b8a6_0%,#99f6e4_22%,#f0fdfa_50%,#99f6e4_78%,#14b8a6_100%)]",
    ribbonText: "text-[#042f2e]",
  },
  overwatch: {
    rim: "bg-[linear-gradient(135deg,#1e3a8a_0%,#e0f2fe_18%,#67e8f9_36%,#ffffff_52%,#3b82f6_74%,#cffafe_100%)]",
    sheen:
      "bg-[linear-gradient(115deg,transparent_32%,rgba(224,242,254,.08)_46%,transparent_60%)]",
    ribbon:
      "bg-[linear-gradient(90deg,#38bdf8_0%,#a5f3fc_22%,#ffffff_50%,#a5f3fc_78%,#38bdf8_100%)]",
    ribbonText: "text-[#0c1a2e]",
  },
  neutral: {
    rim: "bg-[linear-gradient(135deg,#334155_0%,#e2e8f0_20%,#64748b_40%,#f8fafc_56%,#475569_76%,#cbd5e1_100%)]",
    sheen:
      "bg-[linear-gradient(115deg,transparent_32%,rgba(226,232,240,.06)_46%,transparent_60%)]",
    ribbon:
      "bg-[linear-gradient(90deg,#64748b_0%,#cbd5e1_22%,#f8fafc_50%,#cbd5e1_78%,#64748b_100%)]",
    ribbonText: "text-[#0f172a]",
  },
};
