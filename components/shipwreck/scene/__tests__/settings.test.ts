import { Color, LinearSRGBColorSpace } from "three";
import { WRECK_IDS } from "@/lib/shipwreck/ships";
import {
  buildCoastGeometry,
  coastToScene,
  COAST_FADE_TO_M,
  KEA_HEIGHT_SCALE,
} from "../Coast";
import {
  BRITANNIC_MINE,
  BRITANNIC_WRECK,
  DAY_LOOKS,
  dayLookOf,
  isDaylit,
  CARPATHIA_HIT,
  CONCORDIA_NIGHT,
  EMPRESS_MIST,
  MIST_CONTRAST,
  mistDensity,
  moonPosition,
  FITZGERALD_HEADING_DEG,
  LUSITANIA_DAYLIGHT,
  NIGHT_FOG,
  NIGHT_SEA_FOG,
  POSEIDON_DAY_LOOK,
  SCENE_SETTINGS,
  sceneSettingsFor,
  sunDirection,
  sunPosition,
  LUSITANIA_HIT,
  THALIA_DAYLIGHT,
  THALIA_HEADING_DEG,
} from "../settings";
import {
  STORM_NIGHT,
  lightningAt,
  stormDaylight,
  stormLightAt,
} from "../storm";
import otherShips from "./fixtures/otherShipsSettings.json";
import otherTimes from "./fixtures/otherShipsTimes.json";

describe("SCENE_SETTINGS", () => {
  it("has a scene for every wreck", () => {
    for (const id of WRECK_IDS) expect(SCENE_SETTINGS[id]).toBeDefined();
  });

  it("keeps the Titanic's night exactly as 1.0 had it", () => {
    // 1.0's constants, written out: the starlit horizon (linear) and the
    // blue-black water.
    const fog1 = new Color().setRGB(0.014, 0.0195, 0.032, LinearSRGBColorSpace);
    expect(NIGHT_FOG.equals(fog1)).toBe(true);
    expect(NIGHT_SEA_FOG.getHex()).toBe(0x02121c);
    expect(SCENE_SETTINGS.titanic).toEqual({
      timeOfDay: "night",
      sun: null,
      fog: `#${fog1.getHexString()}`,
      underwaterFog: "#02121c",
      coast: false,
      iceberg: true,
    });
  });

  it("gives the Lusitania her sunny afternoon off the coast", () => {
    const s = SCENE_SETTINGS.lusitania;
    expect(s.timeOfDay).toBe("afternoon");
    expect(s.coast).toBe(true);
    expect(s.iceberg).toBe(false);
    expect(s.sun).not.toBeNull();
    // The sun is the one computed for the place and the hour.
    const sun = sunPosition(
      LUSITANIA_HIT.latDeg,
      LUSITANIA_HIT.lonDeg,
      LUSITANIA_HIT.utcMs
    );
    expect(s.sun?.elevationDeg).toBeCloseTo(sun.elevationDeg, 1);
    expect(s.sun?.azimuthDeg).toBeCloseTo(sun.azimuthDeg, 1);
  });
});

describe("the other ships' scenes stay as they were (Task 6)", () => {
  it("keeps the Lusitania's and the Fitzgerald's settings exactly", () => {
    const sun = sunPosition(
      LUSITANIA_HIT.latDeg,
      LUSITANIA_HIT.lonDeg,
      LUSITANIA_HIT.utcMs
    );
    const r2 = (v: number) => Math.round(v * 100) / 100;
    expect(SCENE_SETTINGS.lusitania).toEqual({
      timeOfDay: "afternoon",
      sun: {
        elevationDeg: r2(sun.elevationDeg),
        azimuthDeg: r2(sun.azimuthDeg),
      },
      fog: "#bccddb",
      underwaterFog: "#2f7564",
      coast: true,
      iceberg: false,
      headingDeg: 93,
    });
    expect(SCENE_SETTINGS.fitzgerald).toEqual({
      timeOfDay: "storm-dusk",
      sun: null,
      fog: "#6b7377",
      underwaterFog: "#1d302d",
      coast: false,
      iceberg: false,
      headingDeg: FITZGERALD_HEADING_DEG,
      storm: true,
      snow: true,
    });
    // The afternoon's look, once the scene's constants, written out.
    expect(LUSITANIA_DAYLIGHT).toEqual({
      zenith: [0.045, 0.16, 0.55],
      hazeDensity: 0.000027,
      seaDeep: [0.008, 0.036, 0.05],
      seaScatter: [0.012, 0.05, 0.05],
      seaUnder: [0.22, 0.5, 0.44],
      deepWater: "#0c3a33",
      underDensity: [0.0085, 0.0125],
      sunUnder: "#9fe0cf",
      shafts: [0.55, 0.85, 0.7],
      floor: "#c8bc9e",
      caustics: 0.12,
      sunColor: 0xfff0d8,
      sunIntensity: 4,
      skyColor: 0xa9c8ee,
      skyGround: 0x2f4a4c,
      skyIntensity: 0.75,
    });
  });
});

describe("the Carpathia's summer morning (R6, R7)", () => {
  const s = SCENE_SETTINGS.carpathia;

  it("is the daylight pipeline in the open Atlantic: no coast, no iceberg", () => {
    expect(s.timeOfDay).toBe("afternoon");
    expect(s.coast).toBe(false);
    expect(s.iceberg).toBe(false);
    expect(s.storm).toBeUndefined();
  });

  it("puts the sun where it was at her wreck at 9:15 AM BST, 17 July 1918", () => {
    // 49°30.03' N 10°43.04' W, 08:15 GMT.
    expect(CARPATHIA_HIT.latDeg).toBeCloseTo(49.5005, 4);
    expect(CARPATHIA_HIT.lonDeg).toBeCloseTo(-10.71733, 4);
    expect(new Date(CARPATHIA_HIT.utcMs).toISOString()).toBe(
      "1918-07-17T08:15:00.000Z"
    );
    const sun = sunPosition(
      CARPATHIA_HIT.latDeg,
      CARPATHIA_HIT.lonDeg,
      CARPATHIA_HIT.utcMs
    );
    expect(s.sun?.elevationDeg).toBeCloseTo(sun.elevationDeg, 1);
    expect(s.sun?.azimuthDeg).toBeCloseTo(sun.azimuthDeg, 1);
    // Low-ish in the east: about 30° up, near due east.
    expect(s.sun!.elevationDeg).toBeGreaterThan(25);
    expect(s.sun!.elevationDeg).toBeLessThan(35);
    expect(s.sun!.azimuthDeg).toBeGreaterThan(80);
    expect(s.sun!.azimuthDeg).toBeLessThan(100);
  });

  it("has her convoy, broken cloud, small whitecaps and a faint sea mirror (R12, R7); no other ship does", () => {
    expect(s.convoy).toBe(true);
    expect(s.daylight?.clouds).toBe(0.5);
    expect(s.daylight?.whitecaps).toBe(0.03);
    expect(s.daylight?.mirror).toBeGreaterThan(0);
    expect(s.daylight?.mirror).toBeLessThan(0.6);
    for (const id of [
      "titanic",
      "lusitania",
      "fitzgerald",
      "britannic",
    ] as const) {
      expect(SCENE_SETTINGS[id].convoy).toBeUndefined();
      expect(SCENE_SETTINGS[id].daylight?.clouds).toBeUndefined();
      expect(SCENE_SETTINGS[id].daylight?.whitecaps).toBeUndefined();
      expect(SCENE_SETTINGS[id].daylight?.mirror).toBeUndefined();
    }
  });

  it("heads her west for Boston, so her port side faces south", () => {
    expect(s.headingDeg).toBeGreaterThanOrEqual(255);
    expect(s.headingDeg).toBeLessThanOrEqual(290);
    // South (180°) lies on her port side (scene -z).
    const south = sunDirection(
      { elevationDeg: 0, azimuthDeg: 180 },
      s.headingDeg!
    );
    expect(south[2]).toBeLessThan(-0.9);
  });

  it("is a different morning: greyer haze, a deep blue sea, blue water below", () => {
    const look = s.daylight!;
    expect(look).toBeDefined();
    expect(s.fog).not.toBe(SCENE_SETTINGS.lusitania.fog);
    // A thicker haze and a paler, greyer sky overhead (broken cloud).
    expect(look.hazeDensity).toBeGreaterThan(LUSITANIA_DAYLIGHT.hazeDensity);
    const sat = (c: readonly number[]) => Math.max(...c) - Math.min(...c);
    expect(sat(look.zenith)).toBeLessThan(sat(LUSITANIA_DAYLIGHT.zenith));
    // Blue, not the Celtic Sea's green: blue over green in the sea, under
    // it and toward the floor.
    for (const c of [look.seaDeep, look.seaScatter, look.seaUnder])
      expect(c[2]).toBeGreaterThan(c[1]);
    for (const hex of [s.underwaterFog, look.deepWater]) {
      const c = new Color(hex);
      expect(c.b).toBeGreaterThan(c.g);
    }
    // Clear enough to see her 120 m off at the floor (exp² fog > 0.35).
    const [, deep] = look.underDensity;
    expect(Math.exp(-((deep * 120) ** 2))).toBeGreaterThan(0.35);
    // The sea rougher than the Lusitania's calm (a moderate sea).
    expect(look.ripple).toBeGreaterThan(0.34);
    // A stronger sky fill, lit from the sea below too, for her shaded
    // port side under a low sun (the dazzle's white must read white); the
    // sun no stronger than the Lusitania's, so the sunlit side holds.
    expect(look.skyIntensity).toBeGreaterThan(
      LUSITANIA_DAYLIGHT.skyIntensity * 1.5
    );
    expect(
      new Color(look.skyGround).getHSL({ h: 0, s: 0, l: 0 }).l
    ).toBeGreaterThan(
      new Color(LUSITANIA_DAYLIGHT.skyGround).getHSL({ h: 0, s: 0, l: 0 }).l
    );
    expect(look.sunIntensity).toBeLessThanOrEqual(
      LUSITANIA_DAYLIGHT.sunIntensity
    );
  });
});

describe("the Britannic's morning (1.4)", () => {
  it("keeps every other ship's scene exactly as it was", () => {
    expect(SCENE_SETTINGS.lusitania).toEqual({
      timeOfDay: "afternoon",
      sun: { elevationDeg: 50.01, azimuthDeg: 218.66 },
      fog: "#bccddb",
      underwaterFog: "#2f7564",
      coast: true,
      iceberg: false,
      headingDeg: 93,
    });
    expect(SCENE_SETTINGS.fitzgerald).toEqual({
      timeOfDay: "storm-dusk",
      sun: null,
      fog: "#6b7377",
      underwaterFog: "#1d302d",
      coast: false,
      iceberg: false,
      headingDeg: 141,
      storm: true,
      snow: true,
    });
    // The afternoon's look is the 1.1 constants.
    expect(dayLookOf(SCENE_SETTINGS.lusitania)).toBe(DAY_LOOKS.afternoon);
    expect(DAY_LOOKS.afternoon.fogDensity).toBe(0.000027);
    expect(DAY_LOOKS.afternoon.deepWater).toBe(0x0c3a33);
  });

  it("is a daylit morning off Kea with the sun computed for 8:12 AM EET", () => {
    const s = SCENE_SETTINGS.britannic;
    expect(s.timeOfDay).toBe("morning");
    expect(isDaylit(s)).toBe(true);
    expect(isDaylit(SCENE_SETTINGS.titanic)).toBe(false);
    expect(s.coast).toBe(true);
    expect(s.iceberg).toBe(false);
    expect(s.headingDeg).toBe(18);
    // 06:12 UTC (EET is UTC+2) at 37.7° N 24.3° E: about 10° up, ESE.
    expect(BRITANNIC_MINE.utcMs).toBe(Date.UTC(1916, 10, 21, 6, 12));
    const sun = sunPosition(
      BRITANNIC_MINE.latDeg,
      BRITANNIC_MINE.lonDeg,
      BRITANNIC_MINE.utcMs
    );
    expect(s.sun?.elevationDeg).toBeCloseTo(sun.elevationDeg, 1);
    expect(s.sun?.azimuthDeg).toBeCloseTo(sun.azimuthDeg, 1);
    expect(sun.elevationDeg).toBeGreaterThan(5);
    expect(sun.elevationDeg).toBeLessThan(15);
    expect(sun.azimuthDeg).toBeGreaterThan(110);
    expect(sun.azimuthDeg).toBeLessThan(135);
    // After her turn (heading about 88°) the sun is on her starboard bow.
    const d = sunDirection(s.sun!, 88);
    expect(d[0]).toBeGreaterThan(0);
    expect(d[2]).toBeGreaterThan(0);
    expect(dayLookOf(s)).toBe(DAY_LOOKS.morning);
  });

  it("draws Kea ahead to starboard after her turn, Attica and Makronisos low to port", () => {
    const g = buildCoastGeometry("britannic");
    const p = g.getAttribute("position");
    let top = 0;
    for (let i = 0; i < p.count; i += 1) {
      const d = Math.hypot(p.getX(i), p.getZ(i));
      if (d > COAST_FADE_TO_M) expect(p.getY(i)).toBeLessThan(0);
      top = Math.max(top, p.getY(i));
    }
    // Kea's hills reach about 560 m (Profitis Ilias, 568 m), drawn true.
    expect(KEA_HEIGHT_SCALE).toBe(1);
    expect(top / KEA_HEIGHT_SCALE).toBeGreaterThan(450);
    expect(top / KEA_HEIGHT_SCALE).toBeLessThan(600);
    // Port St Nikolo light (37.6673 N 24.3139 E) from the mine: about
    // 7 km off, east-south-east (scene +z is starboard of her 18°).
    const [lx, lz] = coastToScene(37.6673, 24.3139, BRITANNIC_MINE);
    const lightBearing = (Math.atan2(lz, lx) * 180) / Math.PI + 18;
    expect(Math.hypot(lx, lz)).toBeGreaterThan(6000);
    expect(Math.hypot(lx, lz)).toBeLessThan(8000);
    expect(lightBearing).toBeGreaterThan(100);
    expect(lightBearing).toBeLessThan(125);
    // Her wreck (where the sim's run ends, about 4.2 km on) is about
    // 1.5–2.5 nmi from Kea's north-west shore: the light is ahead to
    // starboard of her new heading (88°).
    const [wx, wz] = coastToScene(
      BRITANNIC_WRECK.latDeg,
      BRITANNIC_WRECK.lonDeg,
      BRITANNIC_MINE
    );
    expect(Math.hypot(wx, wz)).toBeGreaterThan(3800);
    expect(Math.hypot(wx, wz)).toBeLessThan(4600);
    const rel = (Math.atan2(lz - wz, lx - wx) * 180) / Math.PI + 18 - 88;
    expect(rel).toBeGreaterThan(20);
    expect(rel).toBeLessThan(120);
    // Cape Sounion (37.650 N 24.026 E) lies to port, about 19 km off.
    const [sx, sz] = coastToScene(37.6501, 24.0263, BRITANNIC_MINE);
    expect(sz).toBeLessThan(0);
    expect(Math.hypot(sx, sz)).toBeGreaterThan(17000);
    expect(Math.hypot(sx, sz)).toBeLessThan(21000);
    g.dispose();
  });

  it("puts the scene's origin where her run ends at her wreck (within 300 m)", () => {
    // The sim's real run ends 2,575 m along 18° and 3,334 m to starboard.
    const [wx, wz] = coastToScene(
      BRITANNIC_WRECK.latDeg,
      BRITANNIC_WRECK.lonDeg,
      BRITANNIC_MINE
    );
    expect(Math.hypot(wx - 2575, wz - 3334)).toBeLessThan(300);
  });
});

describe("sunPosition", () => {
  it("puts the sun about 50° up in the south-south-west at 2:10 PM on 7 May 1915, 51.4° N", () => {
    const sun = sunPosition(
      LUSITANIA_HIT.latDeg,
      LUSITANIA_HIT.lonDeg,
      LUSITANIA_HIT.utcMs
    );
    expect(sun.elevationDeg).toBeGreaterThan(48);
    expect(sun.elevationDeg).toBeLessThan(55);
    expect(sun.azimuthDeg).toBeGreaterThan(200);
    expect(sun.azimuthDeg).toBeLessThan(230);
  });

  it("matches known positions (NOAA calculator)", () => {
    // Greenwich, the June solstice at noon: 62° up, due south.
    const june = sunPosition(51.4769, 0, Date.UTC(2000, 5, 21, 12, 0));
    expect(june.elevationDeg).toBeCloseTo(61.96, 0);
    expect(Math.abs(june.azimuthDeg - 180)).toBeLessThan(1.5);
    // The equator at the March equinox, 6 AM local: on the eastern horizon.
    const dawn = sunPosition(0, 0, Date.UTC(2023, 2, 20, 6, 7));
    expect(Math.abs(dawn.elevationDeg)).toBeLessThan(1);
    expect(dawn.azimuthDeg).toBeCloseTo(90, 0);
  });
});

describe("sunDirection", () => {
  it("turns a true bearing into the scene's axes (x her heading, z starboard)", () => {
    // Heading due east: north is on her port side (-z), south to starboard.
    const north = sunDirection({ elevationDeg: 0, azimuthDeg: 0 }, 90);
    expect(north[0]).toBeCloseTo(0, 5);
    expect(north[2]).toBeCloseTo(-1, 5);
    const up = sunDirection({ elevationDeg: 90, azimuthDeg: 0 }, 90);
    expect(up[1]).toBeCloseTo(1, 5);
    // Her afternoon: the sun is abaft her starboard beam.
    const s = SCENE_SETTINGS.lusitania;
    const d = sunDirection(s.sun!, s.headingDeg!);
    expect(d[0]).toBeLessThan(0);
    expect(d[2]).toBeGreaterThan(0);
    expect(Math.hypot(d[0], d[1], d[2])).toBeCloseTo(1, 6);
  });
});

describe("the coast", () => {
  it("stays inside the camera's far plane (42 km), its ends under the sea", () => {
    const g = buildCoastGeometry();
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i += 1) {
      const d = Math.hypot(p.getX(i), p.getZ(i));
      if (d > 40000) expect(p.getY(i)).toBeLessThan(0);
      if (d > COAST_FADE_TO_M) expect(p.getY(i)).toBeLessThan(0);
    }
    // The Old Head bears north by east (about 13° true) from where she was
    // hit, about 21 km off (scene -z is 3° west of north at heading 93°).
    const [x, z] = coastToScene(51.6036, -8.5322);
    expect(Math.hypot(x, z)).toBeGreaterThan(19000);
    expect(Math.hypot(x, z)).toBeLessThan(23000);
    const trueBearing = (Math.atan2(x, -z) * 180) / Math.PI + 3;
    expect(trueBearing).toBeGreaterThan(8);
    expect(trueBearing).toBeLessThan(18);
    g.dispose();
  });
});

describe("the Concordia's January night (Task 6)", () => {
  it("leaves every other ship's scene exactly as it was", () => {
    // Written from SCENE_SETTINGS before her night was added.
    const before = otherShips as Record<string, unknown>;
    for (const id of Object.keys(before))
      expect(
        JSON.parse(
          JSON.stringify(SCENE_SETTINGS[id as keyof typeof SCENE_SETTINGS])
        )
      ).toEqual(before[id]);
  });

  it("is a night by Giglio: the coast, no iceberg, her heading 350°", () => {
    const s = SCENE_SETTINGS.concordia;
    expect(s.timeOfDay).toBe("night");
    expect(s.sun).toBeNull();
    expect(s.coast).toBe(true);
    expect(s.iceberg).toBe(false);
    expect(s.headingDeg).toBe(CONCORDIA_NIGHT.headingDeg);
    expect(CONCORDIA_NIGHT.headingDeg).toBe(350);
    // A light north-east chop, a little cloud: looks only.
    expect(s.chop).toBeGreaterThan(0.18);
    expect(s.chop).toBeLessThan(0.6);
    expect(s.clouds).toBeGreaterThan(0);
    expect(s.clouds).toBeLessThan(0.6);
    expect(s.moon).toEqual({
      latDeg: CONCORDIA_NIGHT.latDeg,
      lonDeg: CONCORDIA_NIGHT.lonDeg,
      utcMs: CONCORDIA_NIGHT.utcMs,
    });
  });

  it("puts the moon where it stood: down at the strike, rising in the east about 22:05", () => {
    const { latDeg, lonDeg } = CONCORDIA_NIGHT;
    const at = (h: number, m: number, s = 0) =>
      moonPosition(latDeg, lonDeg, Date.UTC(2012, 0, 13, h - 1, m, s));
    // 21:45:07 CET: under the eastern horizon (no moon at the strike).
    const strike = at(21, 45, 7);
    expect(strike.elevationDeg).toBeLessThan(-3);
    // Rising: timeanddate.com gives moonrise at Rome 21:59 CET at 91°;
    // Giglio is 1.58° west, about 6.5 minutes later. Rising is when the
    // centre is 0.83° under the true horizon (refraction, the disc).
    const rise = at(22, 5);
    expect(rise.elevationDeg).toBeGreaterThan(-1.6);
    expect(rise.elevationDeg).toBeLessThan(0);
    expect(rise.azimuthDeg).toBeGreaterThan(88);
    expect(rise.azimuthDeg).toBeLessThan(94);
    // Her rest (00:41): about 25° up in the east-south-east, waning
    // gibbous (timeanddate: 83.9% lit on the 13th, 74.5% on the 14th).
    const rest = at(24, 41);
    expect(rest.elevationDeg).toBeGreaterThan(23);
    expect(rest.elevationDeg).toBeLessThan(28);
    expect(rest.azimuthDeg).toBeGreaterThan(115);
    expect(rest.azimuthDeg).toBeLessThan(124);
    expect(rest.lit).toBeGreaterThan(0.74);
    expect(rest.lit).toBeLessThan(0.84);
  });
});

describe("the Poseidon's night (Task 9)", () => {
  it("leaves every other ship's scene, at every hour, as it was", () => {
    // Written from sceneSettingsFor at 1.10.0's settings (before her
    // night), every ship but her, every time she offers.
    const before = otherTimes as Record<string, unknown>;
    expect(Object.keys(before).length).toBeGreaterThanOrEqual(20);
    for (const key of Object.keys(before)) {
      const [id, time] = key.split(":");
      expect(
        JSON.parse(
          JSON.stringify(
            sceneSettingsFor(id as keyof typeof SCENE_SETTINGS, time)
          )
        )
      ).toEqual(before[key]);
    }
  });

  it("is a starlit, moonless storm night in the open ocean", () => {
    const s = SCENE_SETTINGS.poseidon;
    expect(s.timeOfDay).toBe("storm-dusk");
    expect(s.storm).toBe(true);
    expect(s.stormLight).toBe(0);
    expect(s.stars).toBe(true);
    expect(s.moon).toBeUndefined();
    expect(s.sun).toBeNull();
    expect(s.coast).toBe(false);
    expect(s.iceberg).toBe(false);
    expect(s.snow).toBeUndefined();
    // The 1.0 night's horizon haze; a deep blue ocean under it.
    expect(s.fog).toBe(`#${NIGHT_FOG.getHexString()}`);
    const under = new Color(s.underwaterFog);
    expect(under.b).toBeGreaterThan(under.r);
  });

  it("is a grey overcast by day (the time button), with no stars", () => {
    const day = sceneSettingsFor("poseidon", "storm-day");
    expect(day.stormLight).toBe(1);
    expect(day.stars).toBeUndefined();
    expect(day.storm).toBe(true);
    expect(day.fog).toBe(POSEIDON_DAY_LOOK.fog);
    expect(day.underwaterFog).toBe(POSEIDON_DAY_LOOK.underwaterFog);
    expect(sceneSettingsFor("poseidon", "real")).toBe(SCENE_SETTINGS.poseidon);
    // The Fitzgerald's storm by day is her overcast, lit (unchanged).
    expect(sceneSettingsFor("fitzgerald", "storm-day")).toEqual({
      ...SCENE_SETTINGS.fitzgerald,
      stormLight: 1,
    });
  });
});

describe("the Empress's foggy night (R13)", () => {
  const s = SCENE_SETTINGS.empress;

  it("is the Titanic's night under fog: no sun, no coast, no iceberg", () => {
    expect(s.timeOfDay).toBe("night");
    expect(s.sun).toBeNull();
    expect(s.coast).toBe(false);
    expect(s.iceberg).toBe(false);
    expect(s.moon).toBeUndefined();
    expect(s.mist).toEqual({ visibilityM: EMPRESS_MIST.visibilityM });
    expect(s.fog).toBe(EMPRESS_MIST.color);
    // A calm river: no more ripple than the Titanic's glassy sea.
    expect(s.chop!).toBeLessThanOrEqual(0.18);
  });

  it("lifts the fog a little over the clear night's horizon, so ships stand out", () => {
    const mist = new Color(EMPRESS_MIST.color);
    expect(mist.r + mist.g + mist.b).toBeGreaterThan(
      NIGHT_FOG.r + NIGHT_FOG.g + NIGHT_FOG.b
    );
    // Still night: dark.
    expect(Math.max(mist.r, mist.g, mist.b)).toBeLessThan(0.05);
  });

  it("is the only night with fog on the water; the Andrea Doria's thins on her clock", () => {
    for (const id of WRECK_IDS) {
      if (id !== "empress") expect(SCENE_SETTINGS[id].mist).toBeUndefined();
      // Her sea fog (the days pipeline's, `days.test.ts`) is hers alone.
      if (id !== "doria") expect(SCENE_SETTINGS[id].seaFog).toBeUndefined();
    }
  });

  it("drops the Andrea Doria's fog and place at the time button's hours", () => {
    for (const time of ["night", "afternoon", "morning", "sunset"]) {
      const at = sceneSettingsFor("doria", time);
      if (at === SCENE_SETTINGS.doria) continue;
      expect(at.seaFog).toBeUndefined();
      expect(at.place).toBeUndefined();
      expect(at.headingDeg).toBe(254);
    }
  });

  it("drops the fog at her other hours (the time button)", () => {
    let others = 0;
    for (const time of ["night", "afternoon", "morning", "sunset"]) {
      const at = sceneSettingsFor("empress", time);
      // (An hour she does not offer is her real night.)
      if (at === s) continue;
      others += 1;
      expect(at.mist).toBeUndefined();
    }
    expect(others).toBeGreaterThan(0);
    expect(sceneSettingsFor("empress", "real")).toBe(s);
  });

  it("leaves MIST_CONTRAST of a dark hull's contrast at the visibility", () => {
    for (const v of [300, 600, 1200]) {
      const d = mistDensity(v);
      expect(Math.exp(-((d * v) ** 2))).toBeCloseTo(MIST_CONTRAST, 9);
    }
    // At 600 m: a ship 150 m off keeps most of her contrast, one 300 m
    // off about half.
    const d = mistDensity(600);
    expect(Math.exp(-((d * 150) ** 2))).toBeGreaterThan(0.75);
    expect(Math.exp(-((d * 300) ** 2))).toBeGreaterThan(0.35);
    expect(Math.exp(-((d * 300) ** 2))).toBeLessThan(0.45);
    expect(Number.isFinite(mistDensity(0))).toBe(true);
  });
});

describe("the American Heritage's midday on the Mississippi (R12)", () => {
  const s = SCENE_SETTINGS.heritage;

  it("is a clear midday in daylight, her bow upstream", () => {
    expect(isDaylit(s)).toBe(true);
    expect(s.timeOfDay).toBe("afternoon");
    expect(s.headingDeg).toBe(THALIA_HEADING_DEG);
    // 12:28 PM CST on 13 November at New Orleans: about 40° up, south.
    expect(s.sun!.elevationDeg).toBeGreaterThan(36);
    expect(s.sun!.elevationDeg).toBeLessThan(44);
    expect(s.sun!.azimuthDeg).toBeGreaterThan(170);
    expect(s.sun!.azimuthDeg).toBeLessThan(200);
    // Clear: no cloud, no coast or iceberg (the riverfront is her own).
    expect(s.daylight?.clouds).toBeUndefined();
    expect(s.coast).toBe(false);
    expect(s.iceberg).toBe(false);
  });

  it("has the river's silty brown-green water, opaque a few metres down", () => {
    const d = THALIA_DAYLIGHT;
    expect(s.daylight).toBe(d);
    // Brown: red over green over blue, in the body, the scatter and under.
    for (const c of [d.seaDeep, d.seaScatter, d.seaUnder]) {
      expect(c[0]).toBeGreaterThanOrEqual(c[1]);
      expect(c[1]).toBeGreaterThan(c[2] * 1.4);
    }
    const under = new Color(s.underwaterFog);
    expect(under.r).toBeGreaterThan(under.b);
    // Far murkier than the open sea's: under 10 m to the last trace.
    const [top] = d.underDensity;
    expect(mistDensity(10)).toBeLessThan(top);
    expect(d.underDensity[0]).toBeGreaterThan(
      LUSITANIA_DAYLIGHT.underDensity[0] * 20
    );
    // No sunlight's ripples reach a silty river bed.
    expect(d.caustics).toBe(0);
  });

  it("is a calm river drifting downstream (a look only)", () => {
    const d = THALIA_DAYLIGHT;
    expect(d.ripple!).toBeLessThanOrEqual(0.34);
    expect(d.whitecaps).toBeUndefined();
    expect(d.flowMs!).toBeGreaterThan(0);
    expect(d.flowMs!).toBeLessThan(1);
    // Only her river and the Arabia's flow.
    for (const id of WRECK_IDS)
      if (id !== "heritage" && id !== "arabia")
        expect(SCENE_SETTINGS[id].daylight?.flowMs).toBeUndefined();
  });
});

describe("the Queen Mary's gale (her R9)", () => {
  it("is a darkened grey gale by day, falling toward dusk on her clock", () => {
    const s = SCENE_SETTINGS.mary;
    expect(s.timeOfDay).toBe("storm-dusk");
    expect(s.storm).toBe(true);
    expect(s.darkened).toBe(true);
    expect(s.snow).toBeUndefined();
    expect(s.stars).toBeUndefined();
    expect(s.coast).toBe(false);
    // No pinned light: her own fall from the grey afternoon.
    expect(s.stormLight).toBeUndefined();
    const rt = { stormLight: null, stormDusk: s.stormDusk! };
    expect(stormLightAt(rt, -60)).toBeCloseTo(1, 9);
    expect(stormLightAt(rt, 0)).toBeGreaterThan(0.9);
    expect(stormLightAt(rt, 120)).toBeLessThan(stormLightAt(rt, 0));
    expect(stormLightAt(rt, 300)).toBeCloseTo(s.stormDusk!.to, 9);
    // Dusk, not night: the ship and the sea still read.
    expect(s.stormDusk!.to).toBeGreaterThan(0.3);
    // The time button's storm by day pins it, and keeps her darkened.
    const day = sceneSettingsFor("mary", "storm-day");
    expect(day.stormLight).toBe(1);
    expect(day.darkened).toBe(true);
    expect(stormLightAt({ ...rt, stormLight: 1 }, 300)).toBe(1);
  });

  it("plays her gale by moonlight at night, still darkened (1.53)", () => {
    const real = SCENE_SETTINGS.mary;
    const s = sceneSettingsFor("mary", "storm-night");
    expect(s.moonlit).toBe(true);
    expect(s.storm).toBe(true);
    expect(s.darkened).toBe(true);
    expect(s.stars).toBeUndefined();
    expect(s.stormDusk).toBeUndefined();
    // Darker than her real dusk, never black: the wave and she still read.
    expect(s.stormLight!).toBeLessThan(real.stormDusk!.to);
    expect(s.stormLight!).toBeGreaterThan(0.1);
    // Her place and her lighter overcast stay.
    expect(s.overcast).toBe(real.overcast);
    expect(s.headingDeg).toBe(real.headingDeg);
    // A blue night haze.
    const fog = new Color(s.fog);
    expect(fog.b).toBeGreaterThan(fog.r);
    // White water brighter than the dark storm's floor.
    expect(STORM_NIGHT.white).toBeGreaterThan(0.18);
  });

  it("flashes lightning into the pinned night light, only when on", () => {
    const rt = { stormLight: 0.2, stormDusk: null };
    const ts = Array.from({ length: 9000 }, (_, i) => -100 + i * 0.05);
    // Off (and for reduced motion): the pinned light, flat.
    expect(ts.every((t) => stormLightAt(rt, t) === 0.2)).toBe(true);
    const on = { ...rt, lightning: true };
    const lit = ts.map((t) => stormLightAt(on, t));
    expect(Math.min(...lit)).toBe(0.2);
    expect(Math.max(...lit)).toBeGreaterThan(0.6);
    expect(Math.max(...lit)).toBeLessThanOrEqual(1);
    // Mostly dark: flashes are brief.
    const flashing = lit.filter((v) => v > 0.25).length / lit.length;
    expect(flashing).toBeGreaterThan(0.005);
    expect(flashing).toBeLessThan(0.08);
    // The same t, the same light (a seek and the movie agree).
    expect(lightningAt(123.45)).toBe(lightningAt(123.45));
    // Never more than two flashes (rises past half) in any second.
    for (let a = 0; a < ts.length - 20; a += 1) {
      let rises = 0;
      for (let i = a + 1; i <= a + 20; i += 1)
        if (lightningAt(ts[i]) > 0.5 && lightningAt(ts[i - 1]) <= 0.5)
          rises += 1;
      expect(rises).toBeLessThanOrEqual(2);
    }
  });

  it("leaves the Fitzgerald's light on her sun", () => {
    expect(stormLightAt({ stormLight: null }, 0)).toBe(stormDaylight(0));
    expect(stormLightAt({ stormLight: null, stormDusk: null }, 4000)).toBe(
      stormDaylight(4000)
    );
  });
});
