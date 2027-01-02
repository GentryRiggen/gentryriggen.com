import { advance, linkOf, roomAt, route } from "../house/space";
import { KINDS } from "../kinds";
import { DT, isHid, kidRoom, putDown, unfold, type Say } from "../kid";
import { looksOf } from "../eye";
import { between, next } from "../rng";
import type {
  Clue,
  ClueKind,
  Found,
  Intent,
  KindId,
  Link,
  Looks,
  Place,
  Round,
  SpotId,
  Target,
} from "../types";
import { adrift, hunch, stock, weigh, wonders, type Draft } from "./clues";
import { decide, doubts, isEnough, isOff } from "./decide";
import {
  blamesSea,
  gapTo,
  granView,
  looksLike,
  seesKid,
  seesStir,
} from "./view";

/** Gran on her feet: she looks, thinks, goes, pokes, sits on you, chases. */

const USE_SECS = 3.1;
const ARM = 0.62;
/** How long she shuts her eyes when she has touched you. */
const SHUT = 3.2;
/** How long she is sure that you are somewhere near. */
const KEEN = 14;
/** After you up the stairs she is quick as well. */
const PUFF = 1.35;

/** She says so of the sea no oftener than this. */
const SEASICK = 15;

const now = (r: Round): number => r.tick / 30;

const mayUse =
  (r: Round) =>
  (l: Link): boolean =>
    (l.kind !== "slide" || Boolean(r.night.isSlider)) &&
    (l.kind !== "secret" || r.gran.mind.memory.knowsSecret);

function bubble(
  r: Round,
  clue: NonNullable<Round["gran"]["bubble"]>["clue"],
  secs: number,
  more: Partial<NonNullable<Round["gran"]["bubble"]>> = {}
): void {
  r.gran.bubble = { clue, until: now(r) + secs, ...more };
}

/** A clue goes into her head. The same one again only freshens it. */
export function notice(r: Round, draft: Draft, say: Say): Clue | null {
  const { mind } = r.gran;
  if (!r.night.clues.includes(draft.kind)) return null;
  const was = mind.clues.find(
    (c) =>
      c.kind === draft.kind &&
      c.room === draft.room &&
      c.thing === draft.thing &&
      now(r) - c.born < (draft.kind === "noise" ? 2.5 : 12)
  );
  if (was) {
    was.at = draft.at;
    return null;
  }
  const clue: Clue = { ...draft, id: mind.nextClue, born: now(r) };
  mind.nextClue += 1;
  mind.clues.push(clue);
  say({ is: "clue", clue });
  return clue;
}

/** Which way it is, for her bubble. */
const wayTo = (r: Round, at: Place): -1 | 0 | 1 =>
  at.f !== r.gran.at.f ? 0 : at.x > r.gran.at.x ? 1 : -1;

function think(r: Round, then: Intent, secs: number, say: Say): void {
  const { gran } = r;
  gran.doing = { do: "think", left: secs, then };
  const clue = "clue" in then ? then.clue : null;
  if (then.go === "target" && clue)
    bubble(r, clue.kind, secs + 2.2, {
      thing:
        typeof then.target === "number"
          ? gran.mind.known.find((k) => k.key === then.target)?.kind
          : undefined,
      spot:
        typeof then.target === "string"
          ? r.house.spots.find((s) => s.id === then.target)?.kind
          : undefined,
      count: clue.count,
      spill: clue.spill,
      way: wayTo(r, then.at),
    });
  else if (then.go === "room" && clue)
    bubble(r, clue.kind, secs + 1.6, {
      spill: clue.spill,
      way: wayTo(r, then.at),
    });
  say({ is: "off", intent: then });
}

function set(r: Round, to: Place, intent: Intent): void {
  const legs = route(r.house, r.gran.at, to, mayUse(r), r.night.walk);
  r.gran.doing = { do: "go", legs: legs ?? [], intent };
}

/** An arm's length from it, on the side she is coming from. */
function reach(r: Round, at: Place, arm: number): Place {
  const room = roomAt(r.house, at);
  const isLeft =
    r.gran.at.f === at.f ? r.gran.at.x < at.x : at.x > (room.x0 + room.x1) / 2;
  const x = at.x + (isLeft ? -arm : arm);
  const isIn = x > room.x0 + 0.2 && x < room.x1 - 0.2;
  return { f: at.f, x: isIn ? x : at.x + (isLeft ? arm : -arm) };
}

/** From here she looks at something; and as long as that. */
const GLANCE = 1.15;
const GLANCES = 1.25;
/** Off she goes, then. But no: back she turns, and looks again, closer. */
const AGAIN = 0.4;
export const CLOSER = 1.2;

function begin(r: Round, intent: Intent): void {
  if (intent.go === "room") set(r, intent.at, intent);
  else if (intent.go === "spot") set(r, reach(r, intent.at, 0.3), intent);
  else if (intent.go === "target") set(r, reach(r, intent.at, ARM), intent);
  else if (intent.go === "eye") {
    const isNear = Math.abs(intent.at.x - r.gran.at.x) < GLANCE + 0.3;
    set(r, isNear ? r.gran.at : reach(r, intent.at, GLANCE), intent);
  } else {
    const t = looksLike(r).find((o) => o.key === intent.key);
    const use = t ? KINDS[t.kind].use : "sit";
    const arm =
      t && use !== "sit" && use !== "rock" ? KINDS[t.kind].half + 0.34 : 0.02;
    set(r, arm < 0.1 ? intent.at : reach(r, intent.at, arm), intent);
    r.gran.hasUsed = true;
  }
}

function plan(r: Round, say: Say): void {
  const { gran } = r;
  const doubted = doubts(granView(r));
  if (doubted) {
    // "No, no. I'm not falling for that again."
    gran.mind.clues = gran.mind.clues.filter((c) => c !== doubted.clue);
    say({ is: "doubt", target: doubted.target, at: doubted.at });
    gran.doing = { do: "stare", left: 1.5, key: -9 };
    gran.at.face = doubted.at.x > gran.at.x ? 1 : -1;
    bubble(r, "doubt", 1.5, { thing: doubted.clue.thing });
    return;
  }
  const view = granView(r);
  if (!gran.hasPoked) {
    gran.hasPoked = true;
    // Hot on your heels, she pokes at something for certain.
    const isKeen = now(r) < gran.keen;
    const draft = hunch(view, r.rng, isKeen);
    // Not when there is something better to go by.
    const isCalled =
      isOff(view) || view.mind.clues.some((c) => c.targets.length > 0);
    if (draft && !isCalled) notice(r, draft, say);
  }
  const intent = decide(granView(r), r.rng, {
    hasChecked: gran.hasChecked,
    hasUsed: gran.hasUsed,
    sinceUse: now(r) - gran.lastUse,
  });
  if (intent.go === "spot") gran.hasChecked = isEnough(view);
  const isQuick = intent.go === "room" && !intent.clue;
  think(r, intent, (isQuick ? 0.3 : 0.95) * (r.night.n === 6 ? 0.8 : 1), say);
}

/** "Did that move, or was it the sea?" She can't tell, and lets it be. */
function bySea(r: Round, at: Place, isKid: boolean, say: Say): void {
  const last = r.log.reduce(
    (t, l) => (l.event.is === "sea" && l.event.isKid === isKid ? l.t : t),
    -99
  );
  if (isKid) r.fooledHer = true;
  if (now(r) - last < SEASICK) return;
  if (!isKid) bubble(r, "sea", 1.6);
  say({ is: "sea", at: { f: at.f, x: at.x }, isKid });
}

/** She has looked round: what does the room tell her? */
function takeStock(r: Round, say: Say): void {
  const { gran } = r;
  gran.mind.care = between(r.rng, 0.88, 1.12);
  const v = granView(r);
  // Before she gets used to how it is in here.
  const wants = wonders(v);
  for (const draft of stock(v)) {
    const clue = notice(r, draft, say);
    if (clue?.kind === "prints")
      for (const p of v.prints)
        if (!gran.mind.printsSeen.includes(p.trail))
          gran.mind.printsSeen.push(p.trail);
  }
  const shifted = adrift(v);
  if (shifted) bySea(r, shifted, false, say);
  const before = gran.mind.known;
  gran.mind.odd = v.things
    .filter(
      (t) =>
        !before.some(
          (k) => k.kind === t.kind && k.f === t.f && Math.abs(k.x - t.x) < 0.3
        )
    )
    .map((t) => t.key);
  gran.hasPoked = false;
  // From now on this is how the room is.
  gran.mind.known = [
    ...gran.mind.known.filter(
      (k) =>
        roomAt(r.house, k).id !== v.room &&
        !v.things.some((t) => t.key === k.key)
    ),
    ...v.things,
  ];
  gran.mind.looked[v.room] = now(r);
  gran.mind.wonders = wants;
}

/** What she looked at, and let be, she has no eye for a while. */
const EYED = 32;

/** She has had her look at it. */
function eyed(r: Round, key: number, isTwice: boolean, say: Say): void {
  const { mind } = r.gran;
  mind.wonders = mind.wonders.filter((w) => w.key !== key);
  const draft = isTwice ? weigh(granView(r), key, r.rng) : null;
  if (draft) {
    notice(r, draft, say);
    return;
  }
  mind.cleared.push({ target: key, at: now(r) - 60 + EYED });
  if (key === r.things.length && r.kid.as) passes(r, isTwice, say);
}

/** Right at you she looked, and saw a thing. */
function passes(r: Round, isTwice: boolean, say: Say): void {
  r.fooledHer = true;
  const { f, x } = r.kid.at;
  say({ is: "pass", at: { f, x }, isTwice, ...looksNow(r) });
}

/** What is to be said of your place, for the telling: no business of hers. */
function looksNow(r: Round): { looks?: Looks } {
  const j = r.kid.as && looksOf(r.house, looksLike(r), r.things.length);
  return j ? { looks: { good: j.good, bad: j.bad } } : {};
}

/** Is this what gave it away true, or something you made up? */
export function isLie(
  r: Round,
  kind: ClueKind | null,
  target: Target
): boolean {
  const isKid =
    isHid(r) && (target === r.things.length || target === r.kid.spot);
  if (isKid || kind === null) return false;
  const thing = r.things.find((t) => t.key === target);
  if (kind === "many")
    return Boolean(thing && (thing.isTouched || r.kid.as === thing.kind));
  if (kind === "wrong" || kind === "moved" || kind === "place")
    return Boolean(thing?.isTouched);
  // She was that close, and it was the one beside you.
  if (kind === "hunch") return isBeside(r, target);
  if (kind === "dog") return Boolean(r.ball && r.dog?.hasBall);
  return kind === "prints" || kind === "again" || kind === "feet";
}

const BESIDE = 1.15;
function isBeside(r: Round, target: Target): boolean {
  const { kid } = r;
  const t = r.things.find((o) => o.key === target);
  return Boolean(
    t && kid.as && t.f === kid.at.f && Math.abs(t.x - kid.at.x) < BESIDE
  );
}

const isYou = (r: Round, target: Target): boolean =>
  isHid(r) &&
  (typeof target === "string"
    ? r.kid.spot === target
    : target === r.things.length);

/** Where it is now: a thing may have shuffled off while she walked. */
function whereIs(r: Round, target: Target): Place | null {
  if (typeof target === "string") {
    const s = r.house.spots.find((o) => o.id === target);
    return s ? { f: s.f, x: s.x } : null;
  }
  const t = looksLike(r).find((o) => o.key === target);
  return t ? { f: t.f, x: t.x } : null;
}

const kindAt = (r: Round, key: number): KindId | undefined =>
  looksLike(r).find((o) => o.key === key)?.kind;

export function gasp(r: Round, how: Found, say: Say): void {
  const { gran, kid } = r;
  const seen = looksNow(r);
  kid.stick = null;
  if (kid.carrying !== null) putDown(r, null, () => {});
  if (!kid.at.link) kid.legs = [];
  kid.errand = { do: "stand" };
  // That one is no good to you any more.
  const was = r.pocket.find((o) => o.kind === kid.as);
  if (was) was.isUsed = true;
  unfold(r, () => {});
  r.finds += 1;
  r.wasFound = true;
  r.foundBy = r.foundBy ?? how;
  r.foundAt = r.hunted;
  const gap = kid.at.x - gran.at.x;
  if (Math.abs(gap) > 0.05) gran.at.face = gap > 0 ? 1 : -1;
  gran.doing = { do: "gasp", left: r.night.gasp };
  gran.isHumming = false;
  bubble(r, "aha", 1.4);
  say({ is: "gasp", at: { f: kid.at.f, x: kid.at.x }, how, ...seen });
  const { trust } = gran.mind.memory;
  if (how !== "saw" && how !== "spot")
    trust[how] = Math.min(1.15, trust[how] + 0.25);
  if (r.finds >= r.night.finds) r.ending = "caught";
}

/** It was only a lamp. She minds, and trusts that kind of clue less. */
function fooled(
  r: Round,
  target: Target,
  kind: ClueKind | null,
  say: Say
): void {
  const { gran } = r;
  const { mind } = gran;
  mind.cleared.push({ target, at: now(r) });
  const lie = isLie(r, kind, target);
  if (lie) r.fooledHer = true;
  // You made a fool of her: for a while she doubts what is true.
  if (lie && kind !== "hunch") mind.doubt = now(r) + 40;
  // "Not that one. Then THAT one": what you have been, she looks at in turn.
  mind.clues = mind.clues
    .filter(
      (c) => c.kind === "again" || !c.targets.some((t) => t.target === target)
    )
    .map((c) => ({
      ...c,
      targets: c.targets.filter((t) => t.target !== target),
    }))
    .filter((c) => c.kind !== "again" || c.targets.length > 0);
  if (kind && kind !== "again" && kind !== "hunch")
    mind.memory.trust[kind] = Math.max(0.3, mind.memory.trust[kind] * 0.6);
  const at = whereIs(r, target);
  say({ is: "oops", target, at: at ?? gran.at, clue: kind, isLie: lie });
  gran.doing = { do: "oops", left: 1.7, target };
  bubble(r, "oops", 1.7);
}

/** What is behind there? */
function peer(r: Round, id: SpotId, secs: number, say: Say): void {
  const spot = r.house.spots.find((s) => s.id === id)!;
  r.gran.doing = { do: "check", left: secs, spot: id };
  bubble(r, "look", secs, { spot: spot.kind });
  say({ is: "check", spot: id, at: { f: spot.f, x: spot.x } });
}

function arrive(r: Round, intent: Intent, say: Say): void {
  const { gran } = r;
  const at = whereIs(
    r,
    intent.go === "target"
      ? intent.target
      : intent.go === "use" || intent.go === "eye"
        ? intent.key
        : ""
  );
  if (at) gran.at.face = at.x >= gran.at.x ? 1 : -1;
  if (intent.go === "room") {
    const { clue } = intent;
    if (clue) gran.mind.clues = gran.mind.clues.filter((c) => c.id !== clue.id);
    look(r);
  } else if (intent.go === "target") {
    gran.doing = {
      do: "lean",
      left: 1.05,
      target: intent.target,
      clue: intent.clue,
    };
  } else if (intent.go === "eye") {
    const { key, isTwice } = intent;
    if (!at || at.f !== gran.at.f) {
      look(r);
      return;
    }
    const secs = GLANCES + (isTwice ? AGAIN + CLOSER : 0);
    gran.doing = { do: "eye", left: secs, total: secs, key, isTwice };
    say({ is: "eye", key, at });
  } else if (intent.go === "spot") {
    peer(r, intent.spot, 1.15, say);
  } else {
    const t = looksLike(r).find((o) => o.key === intent.key);
    if (!t || t.f !== gran.at.f || Math.abs(t.x - gran.at.x) > 1.3) {
      look(r);
      return;
    }
    const use = KINDS[t.kind].use;
    gran.doing = {
      do: "use",
      left: USE_SECS,
      total: USE_SECS,
      key: t.key,
      use,
    };
    gran.lastUse = now(r);
    say({
      is: "use",
      key: t.key,
      use,
      isKid: t.key === r.things.length,
      at: { f: t.f, x: t.x },
    });
  }
}
function look(r: Round): void {
  r.gran.doing = { do: "look", left: r.night.look, total: r.night.look };
  bubble(r, "look", r.night.look * 0.7);
}

/** Can she see, or hear, where you have got to? */
function chase(r: Round, say: Say): void {
  const { gran, kid, house } = r;
  const d = gran.doing;
  if (d.do !== "chase") return;
  const isWithHer =
    (kid.at.link !== null && kid.at.link === gran.at.link) ||
    (roomAt(house, kid.at).id === roomAt(house, gran.at).id &&
      !(kid.at.link && linkOf(house, kid.at.link).kind === "secret"));
  const wasSeen = isWithHer && (!isHid(r) || kid.fold > 0);
  if (isWithHer && !gran.at.link === !kid.at.link) {
    const gap = Math.abs(kid.at.x - gran.at.x);
    if (gap < 0.42 && (wasSeen || kid.isMoving)) {
      tag(r, say);
      return;
    }
  }
  if (wasSeen) {
    // She sees where you go, and what you go up.
    const link = kid.at.link ? linkOf(house, kid.at.link) : null;
    d.into = kid.as ? undefined : (kid.spot ?? undefined);
    d.to = link
      ? kid.at.face === Math.sign(link.b.x - link.a.x)
        ? link.b
        : link.a
      : { f: kid.at.f, x: kid.at.x + kid.at.face * 0.9 };
    d.legs =
      route(house, gran.at, link ? d.to : kid.at, mayUse(r), r.night.chase) ??
      [];
  } else if (
    kid.at.link &&
    linkOf(house, kid.at.link).kind === "secret" &&
    !gran.mind.memory.knowsSecret &&
    gran.at.f === kid.at.f &&
    Math.abs(gran.at.x - kid.at.x) < 4
  ) {
    gran.mind.memory.knowsSecret = true;
    say({ is: "sawSecret", at: { f: kid.at.f, x: kid.at.x } });
  }
  const out = advance(house, gran.at, d.legs, r.night.chase, DT, PUFF);
  doorsFor(r, out.door, say);
  if (out.took?.kind === "slide") whee(r, say);
  if (out.took?.kind === "secret")
    say({ is: "secret", at: { f: gran.at.f, x: gran.at.x }, who: "gran" });
  stride(r, out.moved, 0.6, say);
  // Into the coats, before her very eyes!
  if (out.isThere && !wasSeen && d.into) {
    peer(r, d.into, 0.7, say);
    return;
  }
  if (out.isThere && !wasSeen) {
    gran.doing = { do: "huff", left: 1.3 };
    gran.keen = now(r) + KEEN;
    bubble(r, "huh", 1.3);
    say({ is: "lost", at: { f: gran.at.f, x: gran.at.x } });
  }
}

const whee = (r: Round, say: Say): void =>
  say({ is: "whee", at: { f: r.gran.at.f, x: r.gran.at.x } });

/** Got you: she shuts her eyes for a moment, and off you go. */
function tag(r: Round, say: Say): void {
  const { gran, kid } = r;
  r.finds += 1;
  say({ is: "tag", at: { f: kid.at.f, x: kid.at.x } });
  const was = r.pocket.find((o) => o.kind === kid.as);
  if (was) was.isUsed = true;
  unfold(r, () => {});
  if (r.finds >= r.night.finds) {
    r.ending = "caught";
    return;
  }
  gran.doing = { do: "tag", left: SHUT };
  gran.bubble = null;
}

function doorsFor(r: Round, i: number | null, say: Say): void {
  if (i === null) return;
  const d = r.doors[i];
  d.swing = 0.6;
  d.isOpen = false;
  d.by = null;
  r.gran.hasChecked = false;
  r.gran.hasUsed = false;
  r.gran.hasPoked = false;
  say({ is: "door", id: d.id, isOpen: false, who: "gran", isLoud: false });
}

function stride(r: Round, moved: number, every: number, say: Say): void {
  const { gran } = r;
  gran.stride += moved;
  if (gran.stride < every) return;
  gran.stride = 0;
  say({
    is: "step",
    who: "gran",
    gait: gran.doing.do === "chase" ? "run" : "tiptoe",
    at: { f: gran.at.f, x: gran.at.x },
  });
}

/** An open door she left shut, as she comes by. */
function glance(r: Round, say: Say): void {
  const v = granView(r);
  for (const d of v.openDoors) {
    if (Math.sign(d.x - v.at.x) !== v.face) continue;
    const beyond = d.x + v.face * 1.4;
    notice(
      r,
      {
        kind: "door",
        at: { f: d.f, x: beyond },
        room: roomAt(r.house, { f: d.f, x: d.x + v.face * 0.2 }).id,
        targets: [],
        strength: 0.7,
      },
      say
    );
  }
}

/** She hears something: where, and how sure she is. */
export function hear(
  r: Round,
  at: Place,
  strength: number,
  kind: ClueKind,
  say: Say
): void {
  const { gran, house } = r;
  const d = gran.doing;
  if (d.do === "done") return;
  if (r.phase === "count" && r.night.n < 3) return;
  const clue = notice(
    r,
    {
      kind,
      at,
      room: roomAt(house, at).id,
      targets: [],
      strength,
    },
    say
  );
  if (d.do === "chase") {
    if (at.f !== gran.at.f || Math.abs(at.x - gran.at.x) > 1) {
      d.to = at;
      d.legs = route(house, gran.at, at, mayUse(r), r.night.chase) ?? d.legs;
    }
    return;
  }
  if (!clue || r.phase === "count") return;
  if (at.f === gran.at.f) gran.at.face = at.x > gran.at.x ? 1 : -1;
  const isBusy =
    d.do === "poke" ||
    d.do === "lean" ||
    d.do === "use" ||
    d.do === "gasp" ||
    d.do === "tag" ||
    d.do === "oops" ||
    d.do === "stare";
  if (isBusy || gran.at.link || d.do === "think") return;
  const isOnto = d.do === "go" && d.intent.go === "target";
  if (isOnto) return;
  gran.hasChecked = true;
  gran.hasUsed = true;
  plan(r, say);
}

export function hearGiggle(r: Round, say: Say): void {
  const { gran, kid } = r;
  const target: Target = kid.as
    ? r.things.length
    : (kid.spot ?? r.things.length);
  const at = { f: kid.at.f, x: kid.at.x };
  if (gapTo(r) > 8) {
    hear(r, at, 1, "giggle", say);
    return;
  }
  const clue = notice(
    r,
    {
      kind: "giggle",
      at,
      room: kidRoom(r),
      targets: [{ target, weight: 1 }],
      strength: 1.4,
      thing: kid.as ?? undefined,
    },
    say
  );
  const d = gran.doing.do;
  if (!clue || d === "chase" || d === "gasp" || d === "tag") return;
  if (kid.as)
    gran.mind.known = [
      ...gran.mind.known.filter((k) => k.key !== target),
      {
        key: r.things.length,
        kind: kid.as,
        ...at,
        isUp: kid.isUp,
        spot: kid.spot,
        isLit: false,
      },
    ];
  think(r, { go: "target", target, at, clue }, 0.8, say);
}

/** How long a titter keeps her wondering. */
const WONDERS = 7;

/**
 * Only a titter: was that something? She stops, and then has a poke about in
 * here, at whatever she likes the look of least.
 */
export function hearTitter(r: Round, say: Say): void {
  const { gran, kid } = r;
  const at = { f: kid.at.f, x: kid.at.x };
  const d = gran.doing;
  if (gapTo(r) > 8) {
    hear(r, at, 0.6, "noise", say);
    return;
  }
  gran.keen = Math.max(gran.keen, now(r) + WONDERS);
  gran.hasPoked = false;
  // What she is in the middle of she sees through: no titter calls her off.
  if (d.do === "look" || d.do === "check" || d.do === "eye") {
    bubble(r, "huh", 1.1);
    return;
  }
  if (d.do !== "go" || gran.at.link) return;
  if (d.intent.go !== "room" && d.intent.go !== "use") return;
  gran.doing = { do: "stare", left: 1.1, key: -9 };
  bubble(r, "huh", 1.1);
}

/** One step of Gran. */
export function stepGran(r: Round, say: Say): void {
  const { gran, kid, house, night } = r;
  if (gran.bubble && now(r) > gran.bubble.until) gran.bubble = null;
  const d = gran.doing;
  gran.isHumming =
    (d.do === "go" && d.intent.go !== "target") ||
    d.do === "use" ||
    d.do === "look";
  if (d.do === "count" || d.do === "done") return;

  if (d.do === "gasp") {
    d.left -= DT;
    if (d.left <= 0)
      gran.doing = { do: "chase", legs: [], to: { f: kid.at.f, x: kid.at.x } };
    return;
  }
  if (d.do === "chase") {
    chase(r, say);
    return;
  }
  if (d.do === "tag") {
    d.left -= DT;
    if (d.left > 0) return;
    gran.keen = now(r) + KEEN;
    look(r);
    return;
  }
  if (seesKid(r)) {
    gasp(r, "saw", say);
    return;
  }
  const you = r.things.length;
  if (blamesSea(r)) bySea(r, kid.at, true, say);
  // A curtain swings out, and whose are those? She won't stop using her lamp.
  const { feet } = granView(r);
  if (
    feet &&
    (d.do === "go" || d.do === "look" || d.do === "think") &&
    !(d.do === "go" && d.intent.go === "target" && d.intent.target === feet) &&
    !(d.do === "think" && d.then.go === "target" && d.then.target === feet)
  ) {
    const { f, x } = house.spots.find((s) => s.id === feet)!;
    const clue = notice(
      r,
      {
        kind: "feet",
        at: { f, x },
        room: kidRoom(r),
        targets: [{ target: feet, weight: 1 }],
        strength: 1.2,
      },
      say
    );
    if (clue) {
      gran.at.face = x >= gran.at.x ? 1 : -1;
      think(r, { go: "target", target: feet, at: { f, x }, clue }, 1.3, say);
      return;
    }
  }
  const isOnto =
    d.do === "lean"
      ? d.target === you
      : d.do === "go"
        ? d.intent.go === "target" && d.intent.target === you
        : d.do === "think" && d.then.go === "target" && d.then.target === you;
  if (seesStir(r) && isOnto) {
    // Nose to nose, and it walks off: no lamp does that.
    if (d.do === "lean") {
      gasp(r, "stir", say);
      return;
    }
  } else if (seesStir(r) && d.do !== "use" && d.do !== "poke") {
    if (d.do !== "stare") {
      const key = you;
      gran.at.face = kid.at.x >= gran.at.x ? 1 : -1;
      gran.doing = { do: "stare", left: 1.35, key };
      bubble(r, "huh", 1.35, { thing: kid.as ?? undefined });
      say({ is: "stare", key, at: { f: kid.at.f, x: kid.at.x } });
      return;
    }
    // A moment to freeze; after that she knows what she saw.
    if (d.left < 0.9) {
      const at = { f: kid.at.f, x: kid.at.x };
      const clue = notice(
        r,
        {
          kind: "stir",
          at,
          room: kidRoom(r),
          targets: [{ target: d.key, weight: 1 }],
          strength: 1.3,
          thing: kid.as ?? undefined,
        },
        say
      );
      gran.mind.known = [
        ...gran.mind.known.filter((k) => k.key !== d.key),
        {
          key: d.key,
          kind: kid.as!,
          ...at,
          isUp: kid.isUp,
          spot: kid.spot,
          isLit: false,
        },
      ];
      if (clue) think(r, { go: "target", target: d.key, at, clue }, 0.5, say);
    }
  }

  switch (d.do) {
    case "think":
      d.left -= DT;
      if (d.left <= 0) begin(r, d.then);
      return;
    case "go": {
      const was = roomAt(house, gran.at).id;
      const out = advance(house, gran.at, d.legs, night.walk, DT);
      const isIn = roomAt(house, gran.at).id;
      if (out.took?.kind === "slide") whee(r, say);
      if (out.took) {
        gran.hasChecked = false;
        gran.hasUsed = false;
      }
      stride(r, out.moved, 0.5, say);
      if (isIn !== was && !gran.at.link) {
        doorsFor(r, out.door, say);
        // Out she goes... and back round the door frame.
        if (
          night.isBluffer &&
          out.door !== null &&
          d.intent.go === "room" &&
          next(r.rng) < 0.42
        ) {
          const way = gran.at.face;
          const door = house.doors[out.door].x;
          gran.doing = {
            do: "bluff",
            legs: [{ walk: door + way * 0.9 }, { walk: door - way * 0.35 }],
            left: 1.3,
            room: was,
            then: d.intent,
          };
          say({ is: "bluff", at: { f: gran.at.f, x: gran.at.x } });
          return;
        }
        const stale = now(r) - (gran.mind.looked[isIn] ?? -99) > 16;
        if (stale && d.intent.go === "room" && d.intent.room !== isIn) {
          // On the way through: she looks round here first.
          look(r);
          return;
        }
      }
      if (!gran.at.link) glance(r, say);
      if (out.isThere) arrive(r, d.intent, say);
      return;
    }
    case "bluff": {
      if (d.legs.length > 0) {
        advance(house, gran.at, d.legs, night.walk * 1.05, DT);
        return;
      }
      d.left -= DT;
      if (d.left <= 0) set(r, d.then.at, d.then);
      return;
    }
    case "look":
      d.left -= DT;
      // One way, then the other.
      if (d.left <= d.total / 2 && d.left + DT > d.total / 2)
        gran.at.face = -gran.at.face as 1 | -1;
      if (d.left <= 0) {
        takeStock(r, say);
        plan(r, say);
      }
      return;
    case "stare":
      d.left -= DT;
      if (d.left <= 0) plan(r, say);
      return;
    case "eye": {
      const at = whereIs(r, d.key);
      d.left -= DT;
      if (d.isTwice && at && d.left <= CLOSER && d.left + DT > CLOSER) {
        bubble(r, "huh", CLOSER, { thing: kindAt(r, d.key) });
        say({ is: "twice", key: d.key, at });
      }
      if (d.left > 0) return;
      if (at) eyed(r, d.key, d.isTwice, say);
      gran.hasPoked = true;
      plan(r, say);
      return;
    }
    case "lean": {
      d.left -= DT;
      const at = whereIs(r, d.target);
      if (!at || at.f !== gran.at.f || Math.abs(at.x - gran.at.x) > ARM + 0.5) {
        // Gone! Then it isn't there any more, and she looks round.
        const { mind } = gran;
        mind.known = mind.known.filter((k) => k.key !== d.target);
        mind.clues = mind.clues.filter(
          (c) => !c.targets.some((o) => o.target === d.target)
        );
        look(r);
        return;
      }
      if (d.left <= 0) {
        gran.doing = {
          do: "poke",
          left: 0.5,
          target: d.target,
          clue: d.clue,
          isHit: isYou(r, d.target),
        };
        say({ is: "poke", target: d.target, at });
      }
      return;
    }
    case "poke": {
      d.left -= DT;
      if (d.left > 0) return;
      const kind = d.clue?.kind ?? null;
      if (d.isHit && isYou(r, d.target))
        gasp(r, kind ?? (kid.as ? "hunch" : "spot"), say);
      else fooled(r, d.target, kind, say);
      return;
    }
    case "oops":
    case "huff":
      d.left -= DT;
      if (d.left > 0) return;
      if (d.do === "huff") look(r);
      else plan(r, say);
      return;
    case "check":
      d.left -= DT;
      if (d.left > 0) return;
      if (!kid.as && kid.spot === d.spot) {
        gasp(r, "spot", say);
        return;
      }
      gran.mind.cleared.push({ target: d.spot, at: now(r) });
      takeStock(r, say);
      gran.hasPoked = true;
      // What stands there is for her eyes, like everything else.
      if (
        kid.as &&
        kid.spot === d.spot &&
        !gran.mind.wonders.some((w) => w.key === you) &&
        !gran.mind.clues.some((c) => c.targets.some((t) => t.target === you))
      )
        passes(r, false, say);
      plan(r, say);
      return;
    case "use":
      d.left -= DT;
      if (d.left > 0) return;
      say({
        is: "used",
        key: d.key,
        isKid: d.key === r.things.length,
        at: { f: gran.at.f, x: gran.at.x },
      });
      if (d.key === r.things.length && kid.as) r.fooledHer = true;
      plan(r, say);
  }
}

/** Is she using you, this moment? */
export const isUsingKid = (r: Round): boolean =>
  r.gran.doing.do === "use" &&
  r.gran.doing.key === r.things.length &&
  r.kid.as !== null;
