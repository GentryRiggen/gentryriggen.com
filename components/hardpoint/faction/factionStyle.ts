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
