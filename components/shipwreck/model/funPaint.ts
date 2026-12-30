import type { FunPaint } from "@/lib/shipwreck/ships/types";
import { COLORS } from "./buildShip";
import { TITANIC_HULL_PAINT } from "./materials";
import type { ShipPaint, ShipRecipe } from "./titanicRecipe";

/** The Titanic's paint as the recipes' defaults draw it (no `paint`). */
const TITANIC_PAINT: ShipPaint = {
  funnel: COLORS.buff,
  funnelTop: COLORS.black,
  sheerLine: TITANIC_HULL_PAINT.sheerLine,
  name: "TITANIC",
};

/** The liners' black topsides when a recipe names none (the shader's). */
const BLACK_TOPSIDES = 0x121315;

/**
 * A fun paint (1.7) on `base`, her recipe in the livery it is painted over:
 * the same shape, so a swap stays colours only (shipModel's liveries). The
 * hull's topsides, bottom, boot-top and the line under the sheer, the
 * funnels, masts and boats change; walls painted her topsides' colour (a
 * laker's deck edge) follow it, and boxes too where `paintedBoxes` says
 * so (a warship's turrets); the dazzle is off. Everything else (the
 * white houses, the names) stays hers.
 */
export function withFunPaint(base: ShipRecipe, fun: FunPaint): ShipRecipe {
  const own = base.paint ?? TITANIC_PAINT;
  const oldTopsides = own.hull?.topsides ?? BLACK_TOPSIDES;
  // Her bow's wave (the Icon's) is her own paint's alone, as her marks.
  const ownHull = { ...own.hull };
  delete ownHull.sweep;
  const paint: ShipPaint = {
    ...own,
    funnel: fun.funnel,
    funnelTop: fun.funnelTop,
    sheerLine: fun.sheerLine,
    mast: fun.mast ?? own.mast,
    boat: fun.boat ?? own.boat,
    hull: {
      ...ownHull,
      topsides: fun.topsides,
      bottom: fun.bottom,
      boot: fun.boot ?? own.hull?.boot,
    },
    dazzle: false,
  };
  // A mark only her real paint carries (the Concordia's "C", the
  // Poseidon's gold wave) comes off.
  const marked = base.funnels.some(
    (f) =>
      f.emblem?.realOnly ||
      f.wave?.realOnly ||
      f.stripes?.some((st) => st.realOnly)
  );
  // A sailing warship's red trim (the Vasa's) takes the fun paint's
  // "funnel" colour wherever it is painted, and her parts in her topsides'
  // oak (the knee of her head, the gunport lids' outsides) its topsides.
  const trim = base.trimFollowsFunnel ? own.funnel : null;
  const retrim = (c: number) =>
    c === trim ? fun.funnel : c === oldTopsides ? fun.topsides : c;
  // A warship's parts in her topsides' or her masts' grey.
  const repaint = <T extends { color: number }>(p: T): T =>
    p.color === oldTopsides
      ? { ...p, color: fun.topsides }
      : p.color === own.mast
        ? { ...p, color: paint.mast ?? p.color }
        : p;
  return {
    ...base,
    paint,
    blocks: base.blocks?.map((b) =>
      b.wallColor === oldTopsides
        ? { ...b, wallColor: fun.topsides }
        : trim !== null && b.wallColor === trim
          ? { ...b, wallColor: fun.funnel }
          : b
    ),
    ...(trim !== null && {
      boxes: base.boxes?.map((b) => ({ ...b, color: retrim(b.color) })),
      prisms: base.prisms?.map((p) => ({ ...p, color: retrim(p.color) })),
      panels: base.panels?.map((p) => ({ ...p, color: retrim(p.color) })),
      skins: base.skins?.map((sk) => ({ ...sk, color: retrim(sk.color) })),
      slides: base.slides?.map((sl) => ({ ...sl, color: retrim(sl.color) })),
      rig: base.rig?.map((part) => ({
        ...part,
        spars: part.spars.map((sp) =>
          typeof sp.paint === "number" ? { ...sp, paint: retrim(sp.paint) } : sp
        ),
        boxes: part.boxes?.map((b) =>
          typeof b.paint === "number" ? { ...b, paint: retrim(b.paint) } : b
        ),
        ...(part.prisms && {
          prisms: part.prisms.map((p) => ({ ...p, color: retrim(p.color) })),
        }),
        ...(part.skins && {
          skins: part.skins.map((s) =>
            typeof s.paint === "number" ? { ...s, paint: retrim(s.paint) } : s
          ),
        }),
      })),
    }),
    // A warship's turrets and gun houses are painted her topsides' colour
    // (the Arizona's): they follow it too.
    ...(base.paintedBoxes && {
      boxes: base.boxes?.map(repaint),
      solids: base.solids?.map(repaint),
      rounds: base.rounds?.map(repaint),
      masts: base.masts.map((m) =>
        m.shapes
          ? {
              ...m,
              shapes: {
                boxes: m.shapes.boxes.map(repaint),
                solids: m.shapes.solids.map(repaint),
                rounds: m.shapes.rounds.map(repaint),
                panels: m.shapes.panels,
              },
            }
          : m
      ),
    }),
    ...(marked && {
      funnels: base.funnels.map((f) => {
        const striped = f.stripes?.some((st) => st.realOnly);
        if (!f.emblem?.realOnly && !f.wave?.realOnly && !striped) return f;
        const rest = { ...f };
        if (rest.emblem?.realOnly) delete rest.emblem;
        // The Poseidon's gold wave.
        if (rest.wave?.realOnly) delete rest.wave;
        // The Andrea Doria's line's bands.
        if (striped)
          rest.stripes = (rest.stripes ?? []).filter((st) => !st.realOnly);
        return rest;
      }),
    }),
  };
}
