import { createPlaybackStore } from "../../playback";
import type { SimEvent } from "../../sim/events";
import type { SimFrame, SimTrack } from "../../sim/track";
import { DEFAULT_NAME } from "../../style";
import {
  ALBUM_MAX,
  createAlbum,
  memoryBackend,
  newPhotoId,
  overflowIds,
  type AlbumPhoto,
} from "../album";
import { photoCaption, photoFacts, photoName } from "../facts";
import {
  BAND,
  BORDER,
  PHOTO_LONG,
  PHOTO_SHORT,
  centreCrop,
  photoFileName,
  postcardLayout,
} from "../layout";

function frame(t: number): SimFrame {
  return {
    t,
    realT: t,
    bodies: [{ part: "whole", x: 0, y: 0, z: 0, pitch: 0, roll: 0, yaw: 0 }],
    water: [],
    waterAboardT: 0,
    trimDeg: 0,
    listDeg: 0,
    power: 1,
    groundedParts: [],
  };
}

const ev = (kind: SimEvent["kind"], t: number, index?: number): SimEvent =>
  index === undefined ? { kind, t, realT: t } : { kind, t, realT: t, index };

const frames: SimFrame[] = [];
for (let t = 0; t <= 3300; t += 10) frames.push(frame(t));
const NIGHT: SimTrack = {
  frames,
  events: [
    ev("collision", 0),
    ev("rocket", 600, 0),
    ev("boat-lowered", 1200, 3),
    ev("lights-out", 2000),
    ev("breakup", 3000),
    ev("stern-under", 3100),
  ],
  outcome: "sank",
  sankAtT: 3100,
  brokeAtT: 3000,
  breakX: null,
  endT: 3300,
};

function stateAt(t: number) {
  const base = createPlaybackStore().getState();
  return { ...base, ship: "titanic" as const, track: NIGHT, t, realT: t };
}

describe("photo facts", () => {
  it("uses her own name, or the player's name for her", () => {
    expect(photoName("Titanic", null)).toBe("Titanic");
    expect(
      photoName("Titanic", { name: { ...DEFAULT_NAME, text: "  " } })
    ).toBe("Titanic");
    expect(
      photoName("Titanic", { name: { ...DEFAULT_NAME, text: "Big Bob " } })
    ).toBe("Big Bob");
    // Anything a name may not hold is dropped.
    expect(
      photoName("Titanic", { name: { ...DEFAULT_NAME, text: "<b>Hi</b>" } })
    ).toBe("bHib");
  });

  it("captions the chapter playback has passed", () => {
    const before = photoCaption(stateAt(10));
    const later = photoCaption(stateAt(3050));
    expect(before.length).toBeGreaterThan(0);
    expect(later.length).toBeGreaterThan(0);
    expect(later).not.toBe(before);
  });

  it("long after a chapter, says what the HUD's clock line says", () => {
    expect(photoCaption(stateAt(1500))).toBe("25 min after the iceberg");
  });

  it("says just before the hit in a pre-roll", () => {
    const s = { ...stateAt(-30) };
    expect(photoCaption(s)).toMatch(/^Just before/);
  });

  it("shows the clock, or the depth on a dive", () => {
    const facts = photoFacts(stateAt(0), null);
    expect(facts.name).toBe("Titanic");
    expect(facts.when).toBe("11:40 PM");
    const diving = {
      ...stateAt(3300),
      dive: { ...stateAt(3300).dive, phase: "on" as const },
    };
    const dive = photoFacts(diving, null, 3784.4);
    expect(dive.when).toBe("3784 m down");
    expect(dive.caption).toBe("Diving down to her wreck");
  });
});

describe("postcard layout", () => {
  it("crops the middle of the frame to the card's shape", () => {
    expect(centreCrop(2000, 1000, 4, 3)).toEqual({
      x: 333,
      y: 0,
      w: 1333,
      h: 1000,
    });
    expect(centreCrop(1000, 2000, 3, 4)).toEqual({
      x: 0,
      y: 333,
      w: 1000,
      h: 1333,
    });
  });

  it("is landscape for a wide screen and portrait for an upright one", () => {
    const wide = postcardLayout(2266, 1488);
    expect(wide.landscape).toBe(true);
    expect(wide.photo).toEqual({
      x: BORDER,
      y: BORDER,
      w: PHOTO_LONG,
      h: PHOTO_SHORT,
    });
    expect(wide.width).toBe(PHOTO_LONG + 2 * BORDER);
    expect(wide.height).toBe(BORDER + PHOTO_SHORT + BAND);
    expect(wide.crop.w / wide.crop.h).toBeCloseTo(4 / 3, 2);
    const tall = postcardLayout(1170, 2532);
    expect(tall.landscape).toBe(false);
    expect(tall.photo.w).toBe(PHOTO_SHORT);
    expect(tall.crop.w / tall.crop.h).toBeCloseTo(3 / 4, 2);
  });

  it("names the file from the ship and the time, nothing typed", () => {
    const name = photoFileName(
      "titanic",
      new Date(2026, 11, 14, 9, 5, 7).getTime()
    );
    expect(name).toBe("shipwreck-titanic-2026-12-14-090507.jpg");
    expect(photoFileName("../x y", 0)).toMatch(/^shipwreck-xy-/);
  });
});

describe("album", () => {
  const photo = (id: string, takenAt: number): AlbumPhoto => ({
    id,
    takenAt,
    ship: "titanic",
    name: "Titanic",
    bytes: new ArrayBuffer(4),
    type: "image/jpeg",
  });

  it("keeps the newest ALBUM_MAX and lists newest first", async () => {
    const album = createAlbum(memoryBackend());
    for (let i = 0; i < ALBUM_MAX + 3; i++)
      await album.add(photo(`p${i}`, 1000 + i));
    const list = await album.list();
    expect(list).toHaveLength(ALBUM_MAX);
    expect(list[0].id).toBe(`p${ALBUM_MAX + 2}`);
    expect(list.map((p) => p.id)).not.toContain("p0");
    expect(list.map((p) => p.id)).not.toContain("p2");
  });

  it("deletes one photo", async () => {
    const album = createAlbum(memoryBackend());
    await album.add(photo("a", 1));
    await album.add(photo("b", 2));
    await album.remove("a");
    expect((await album.list()).map((p) => p.id)).toEqual(["b"]);
  });

  it("finds the oldest beyond the limit", () => {
    expect(
      overflowIds([photo("x", 3), photo("y", 1), photo("z", 2)], 2)
    ).toEqual(["y"]);
  });

  it("makes ids that differ", () => {
    expect(newPhotoId(5)).not.toBe(newPhotoId(5));
  });
});
