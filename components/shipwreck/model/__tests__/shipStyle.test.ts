import { Mesh, MeshStandardMaterial, type Object3D, type Texture } from "three";
import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { funLiveries } from "@/lib/shipwreck/ships/types";
import type { ShipStyle } from "@/lib/shipwreck/style";
import {
  LETTERS_READ,
  bigBoard,
  bigLetters,
  canBeBig,
  contrastRatio,
  realName,
  styledFunnel,
  styledName,
  topsidesOf,
} from "../shipStyle";
import { createTitanicModel, recipeFor } from "../shipModel";
import { styleFactsOf, studioView } from "../styleFacts";

// The canvases the textures draw need a browser: stand-ins here, a name
// texture named by what it would say.
jest.mock("../textures", () => {
  const { Texture } = jest.requireActual("three");
  const names = new WeakSet<Texture>();
  const tex = () => new Texture() as Texture;
  const nameTex = (name: string, style?: unknown) => {
    const t = tex();
    t.name = `${name}|${JSON.stringify(style ?? null)}`;
    names.add(t);
    return t;
  };
  return {
    acquireShipTextures: (name = "TITANIC", style?: unknown) => ({
      plateNormal: tex(),
      weathering: tex(),
      planks: tex(),
      names: nameTex(name, style),
      dispose() {},
    }),
    releaseShipTextures() {},
    acquireNameTexture: nameTex,
    releaseNameTexture() {},
    isNameTexture: (t: Texture | null | undefined) => !!t && names.has(t),
    acquireDazzleTexture: () => tex(),
    releaseDazzleTexture() {},
  };
});

// No 2D canvas in jsdom: the funnels' letters draw nothing here.
beforeAll(() => {
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

const STYLE: ShipStyle = {
  name: { text: "SUPER LEO", font: "bold", color: "yellow", big: false },
  funnel: {
    pattern: "stripe",
    body: "red",
    trim: "white",
    mark: { text: "SL", shape: "star", color: "navy", badge: "gold" },
  },
};

function shown(root: Object3D): Set<Object3D> {
  const out = new Set<Object3D>();
  root.traverseVisible((o) => out.add(o));
  return out;
}

function decalMap(root: Object3D): Texture | null {
  let map: Texture | null = null;
  root.traverse((o) => {
    const m = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (m && !Array.isArray(m) && m.map?.name.includes("|")) map = m.map;
  });
  return map;
}

describe("Make her yours on every ship's model", () => {
  it.each(SHIP_IDS)("%s: dresses and undresses live", (id) => {
    const spec = getShip(id);
    const model = createTitanicModel(spec, { quality: "low", breakX: null });
    const h = model.handles;
    const before = shown(h.root);
    const realMap = decalMap(h.root);

    h.setStyle(STYLE);
    const own = h.funnels.flatMap((g) =>
      g ? g.children.filter((c) => c.userData.ownStyle) : []
    );
    const round = recipeFor(spec).funnels.filter((f) => !f.whaleTail).length;
    // A funnel of her own for each, a mark on each round one.
    expect(own.filter((m) => m.name === "funnel-own")).toHaveLength(
      h.funnels.filter(Boolean).length
    );
    expect(own.filter((m) => m.name === "funnel-mark")).toHaveLength(round);
    // Her own funnel meshes hide under them.
    for (const g of h.funnels) {
      if (!g) continue;
      for (const c of g.children)
        if (!c.userData.ownStyle && (c as Mesh).isMesh)
          expect(c.visible).toBe(false);
    }
    if (realMap) {
      expect(decalMap(h.root)?.name.startsWith("SUPER LEO|")).toBe(true);
    }

    // Another paint keeps her funnels hidden under the player's.
    const other = h.liveries.find((l) => l !== h.livery);
    if (other) {
      h.setLivery(other);
      for (const g of h.funnels) {
        if (!g) continue;
        for (const c of g.children)
          if (!c.userData.ownStyle && (c as Mesh).isMesh)
            expect(c.visible).toBe(false);
      }
      h.setStyle(null);
      h.setLivery(h.liveries[0]);
    } else h.setStyle(null);

    // Back to hers: nothing of the player's left, everything as it was.
    expect(
      h.funnels.flatMap((g) =>
        g ? g.children.filter((c) => c.userData.ownStyle) : []
      )
    ).toHaveLength(0);
    if (!other) expect(shown(h.root)).toEqual(before);
    if (realMap) expect(decalMap(h.root)).toBe(realMap);
    model.dispose();
  });

  it.each(SHIP_IDS)("%s: builds with BIG names", (id) => {
    const spec = getShip(id);
    const model = createTitanicModel(spec, {
      quality: "low",
      breakX: null,
      bigName: true,
    });
    model.handles.setStyle({ ...STYLE, name: { ...STYLE.name!, big: true } });
    model.dispose();
  });

  it("the Britannic keeps a player's name through her paints, and gets her own back", () => {
    const spec = getShip("britannic");
    const model = createTitanicModel(spec, { quality: "low", breakX: null });
    const h = model.handles;
    h.setStyle(STYLE);
    for (const id of h.liveries) {
      h.setLivery(id);
      expect(decalMap(h.root)?.name.startsWith("SUPER LEO|")).toBe(true);
    }
    const last = h.liveries[h.liveries.length - 1];
    h.setStyle(null);
    const real = decalMap(h.root);
    expect(real?.name.startsWith("SUPER LEO|")).toBe(false);
    // Her real board for the paint she wears now.
    h.setLivery(h.liveries[0]);
    h.setLivery(last);
    expect(decalMap(h.root)).toBe(real);
    model.dispose();
  });

  it.each(SHIP_IDS)(
    "%s: warming her paints never shows her funnels through a player's",
    (id) => {
      const model = createTitanicModel(getShip(id), {
        quality: "low",
        breakX: null,
      });
      const h = model.handles;
      h.setStyle(STYLE);
      h.warmLiveries(() => {});
      for (const g of h.funnels) {
        if (!g) continue;
        for (const c of g.children)
          if (!c.userData.ownStyle && (c as Mesh).isMesh)
            expect(c.visible).toBe(false);
      }
      model.dispose();
    }
  );

  it("a fun paint first worn under a player's funnels stays hidden", () => {
    const spec = getShip("titanic");
    const model = createTitanicModel(spec, { quality: "low", breakX: null });
    const h = model.handles;
    h.setStyle(STYLE);
    const fun = funLiveries(spec)[0];
    h.setLivery(fun.id);
    for (const g of h.funnels)
      for (const c of g.children)
        if (!c.userData.ownStyle && (c as Mesh).isMesh)
          expect(c.visible).toBe(false);
    model.dispose();
  });
});

describe("BIG names", () => {
  it("grows a liner's bow boards, keeps their forward end, stays on her side", () => {
    const r = recipeFor(getShip("titanic"));
    const bow = r.names.find((n) => n.where === "bow")!;
    const big = bigBoard(r, bow);
    expect(big.height).toBeGreaterThan(bow.height * 1.25);
    expect(big.x + big.width / 2).toBeCloseTo(bow.x + bow.width / 2, 5);
    expect(big.z - big.height / 2).toBeGreaterThan(r.layout.loadWaterline);
    expect(canBeBig(r)).toBe(true);
  });

  it("leaves a cruise ship's big boards and the stern alone", () => {
    const icon = recipeFor(getShip("icon"));
    for (const n of icon.names)
      if (n.width >= 30) expect(bigBoard(icon, n)).toBe(n);
    const r = recipeFor(getShip("titanic"));
    const stern = r.names.find((n) => n.where === "stern")!;
    expect(bigBoard(r, stern)).toBe(stern);
  });
});

describe("BIG names in her own letters (1.46)", () => {
  it.each(SHIP_IDS)(
    "%s: her bow letters, unless they sit on a strake of their own",
    (id) => {
      const r = recipeFor(getShip(id));
      const bow = realName(r).style?.bow;
      const big = bigLetters(r);
      if (r.paint?.nameGround === undefined) {
        if (bow !== undefined) expect(big).toBe(bow);
        return;
      }
      // On a strake (the Andrea Doria's): the letters that read on her hull.
      expect(contrastRatio(big, topsidesOf(r))).toBeGreaterThanOrEqual(
        LETTERS_READ
      );
    }
  );

  it("the Andrea Doria's: her gold stern letters down her black side, her black ones on the strake", () => {
    const r = recipeFor(getShip("doria"));
    const style = realName(r).style!;
    const big = styledName(r, {
      text: "SUPER LEO",
      font: "hers",
      color: "hers",
      big: true,
    }).style!;
    expect(big.bow).toBe(style.stern);
    expect(big.font).toBe(style.font);
    const real = styledName(r, {
      text: "SUPER LEO",
      font: "hers",
      color: "hers",
      big: false,
    }).style;
    expect(real).toEqual(style);
    // The studio previews her real-size name on the white strake.
    const facts = styleFactsOf(getShip("doria"));
    expect(facts.ground.real).not.toBe(facts.ground.big);
    expect(
      contrastRatio(facts.letters.color, facts.ground.real)
    ).toBeGreaterThanOrEqual(LETTERS_READ);
    expect(facts.letters.big).toBe(style.stern);
  });
});

describe("styled names and funnels", () => {
  it("keeps her own lettering when only the words change", () => {
    const r = recipeFor(getShip("fitzgerald"));
    const s = styledName(r, {
      text: "LEO",
      font: "hers",
      color: "hers",
      big: false,
    });
    expect(s.name).toBe("LEO");
    expect(s.style?.weight).toBe(r.paint?.letters?.weight);
  });

  it("an empty name is her real one", () => {
    const r = recipeFor(getShip("titanic"));
    expect(
      styledName(r, { text: "  ", font: "fancy", color: "red", big: false })
        .name
    ).toBe("TITANIC");
  });

  it("a pattern takes her own marks off and paints its stripes", () => {
    const r = recipeFor(getShip("concordia"));
    const f = r.funnels[0];
    const out = styledFunnel(f, STYLE.funnel!);
    expect(out.funnel.emblem).toBeUndefined();
    expect(out.funnel.bands).toEqual([]);
    expect(out.funnel.stripes).toHaveLength(1);
    expect(out.funnel.semiA).toBe(f.semiA);
  });
});

describe("studio facts", () => {
  it.each(SHIP_IDS)("%s: has a name and camera views", (id) => {
    const spec = getShip(id);
    const facts = styleFactsOf(spec);
    expect(facts.name.length).toBeGreaterThan(0);
    if (facts.funnels > 0)
      expect(studioView(spec, "funnels", false)).not.toBeNull();
    const v = studioView(spec, "name", false);
    if (v)
      for (const n of [...v.cam, ...v.target])
        expect(Number.isFinite(n)).toBe(true);
  });
});
