import { ORDERS, UNITS } from "@/lib/hardpoint/battle/cards";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { CardFaction, CardId, UnitId } from "@/lib/hardpoint/battle/types";
import { EXPRESSIONS } from "@/lib/hardpoint/commander/chatter";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import CardBack from "../battle/CardBack";
import CardFace from "../battle/CardFace";
import MechCard from "../battle/MechCard";
import Portrait, { PORTRAIT_TILE } from "../commander/Portrait";
import { DISPLAY, SAFE_INSETS } from "../styles";
import { FactionCrest } from "./CardParts";
import { factionStyle } from "./factionStyle";

interface CardGalleryProps {
  onClose: () => void;
}

const GROUPS: readonly CardFaction[] = [...FACTION_IDS, "neutral"];

function mechsOf(faction: CardFaction): UnitId[] {
  return Object.values(UNITS)
    .filter((u) => u.faction === faction)
    .sort((a, b) => a.cost - b.cost)
    .map((u) => u.id);
}

function cardsOf(faction: CardFaction): CardId[] {
  const orders = Object.values(ORDERS)
    .filter((o) => o.faction === faction)
    .sort((a, b) => a.cost - b.cost)
    .map((o) => o.id);
  return [...mechsOf(faction), ...orders];
}

/** A board slot on a 390px phone: about 110 by 116. */
const BOARD = "h-[116px] w-[110px] shrink-0";
/** A hand card: 88 by 112. */
const HAND = "h-[112px] w-[88px] shrink-0";
/** A deck builder card on an iPad. */
const LARGE = "aspect-[3/4] w-[150px] shrink-0";

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p
      className={`${DISPLAY} text-[10px] font-bold tracking-wider text-[#e6edf0]/45 uppercase`}
    >
      {children}
    </p>
  );
}

/**
 * Every card of every faction at real board, hand and deck-builder sizes,
 * theirs and yours, with each faction's back and leader. Dev and e2e only:
 * opened from `window.__hardpoint.showCardGallery()`, for comparing the
 * art side by side.
 */
export default function CardGallery({ onClose }: CardGalleryProps) {
  return (
    <div
      role="dialog"
      aria-label="Card gallery"
      data-testid="hp-card-gallery"
      onClick={onClose}
      className={`fixed inset-0 z-[60] overflow-y-auto bg-[radial-gradient(ellipse_at_50%_0%,#1f2b36_0%,#0b0f14_60%)] px-3 ${SAFE_INSETS}`}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 py-4">
        {GROUPS.map((faction) => {
          const mechs = mechsOf(faction);
          const cards = cardsOf(faction);
          const isSide = faction !== "neutral";
          const leader = isSide ? leaderOf(faction) : null;
          return (
            <section
              key={faction}
              data-testid={`hp-gallery-${faction}`}
              className="flex flex-col gap-2 border-b border-[#334155] pb-5"
            >
              <h2
                className={`${DISPLAY} flex items-center gap-2 text-lg font-bold tracking-wide uppercase ${factionStyle(faction).text}`}
              >
                <FactionCrest faction={faction} className="h-7" />
                {isSide ? FACTIONS[faction].name : "Neutral"}
                {isSide && (
                  <span className="text-sm font-semibold tracking-normal normal-case opacity-70">
                    {FACTIONS[faction].traitName}
                  </span>
                )}
              </h2>
              <div className="flex flex-wrap items-end gap-4">
                {leader && (
                  <div className="flex flex-col gap-1">
                    <Label>{leader.name}</Label>
                    <div className="flex items-end gap-2">
                      <span
                        className={`relative block size-28 overflow-hidden rounded-2xl ring-2 ring-[#334155] ${PORTRAIT_TILE[leader.id]}`}
                      >
                        <span className="hp-bob absolute inset-x-0 -bottom-2 block">
                          <Portrait id={leader.id} className="block w-full" />
                        </span>
                      </span>
                      {EXPRESSIONS.map((e) => (
                        <span
                          key={e}
                          className={`relative block size-14 overflow-hidden rounded-xl ring-1 ring-[#334155] ${PORTRAIT_TILE[leader.id]}`}
                        >
                          <Portrait
                            id={leader.id}
                            expression={e}
                            className="pointer-events-none absolute inset-x-0 bottom-0 w-full"
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {isSide && (
                  <div className="flex flex-col gap-1">
                    <Label>Back</Label>
                    <span className={BOARD}>
                      <CardBack cost={2} faction={faction} />
                    </span>
                  </div>
                )}
              </div>
              <Label>Board · yours</Label>
              <div className="flex flex-wrap gap-3 p-1">
                {mechs.map((id, i) => (
                  <span key={id} className={BOARD}>
                    <MechCard
                      unit={id}
                      lane={1}
                      isCloaked={i === 0}
                      hull={
                        i === 1 ? Math.max(1, UNITS[id].hull - 1) : undefined
                      }
                    />
                  </span>
                ))}
              </div>
              <Label>Board · theirs</Label>
              <div className="flex flex-wrap gap-3 p-1">
                {mechs.map((id) => (
                  <span key={id} className={BOARD}>
                    <MechCard unit={id} lane={1} isEnemy isFound />
                  </span>
                ))}
              </div>
              <Label>Hand</Label>
              <div className="flex flex-wrap gap-2 p-1">
                {cards.map((id) => (
                  <span key={id} className={HAND}>
                    <CardFace unit={id} size="hand" />
                  </span>
                ))}
              </div>
              <Label>Deck builder</Label>
              <div className="flex flex-wrap gap-3">
                {cards.map((id) => (
                  <span key={id} className={LARGE}>
                    <CardFace unit={id} size="large" owner={null} />
                  </span>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
