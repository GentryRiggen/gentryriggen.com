import fs from "fs";
import path from "path";
import { metadata } from "@/app/hardpoint/page";
import { metadata as versions } from "@/app/hardpoint/versions/page";
import { HARDPOINT_ICON_VERSION } from "@/lib/hardpoint/version";
import { gameIconPaths } from "../metadata";

jest.mock("@/components/hardpoint/Hardpoint", () => () => null);
jest.mock("@/components/hardpoint/VersionHistory", () => () => null);
jest.mock("@/components/hardpoint/fonts", () => ({
  hpBody: {},
  hpDisplay: {},
}));

const ROOT = path.join(__dirname, "../../..");

describe("Hardpoint home-screen files", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, "public/hardpoint.webmanifest"), "utf8")
  );
  const icons = gameIconPaths("hardpoint", HARDPOINT_ICON_VERSION);

  it("ships every versioned icon the page and manifest name", () => {
    for (const url of Object.values(icons)) {
      expect(fs.existsSync(path.join(ROOT, "public", url))).toBe(true);
    }
  });

  it("links only icons that exist, on both pages", () => {
    const urls = [metadata, versions].flatMap((m) =>
      Array.from(
        JSON.stringify(m.icons).matchAll(/"url":"([^"]+)"/g),
        (k) => k[1]
      )
    );
    expect(urls).toContain(icons.apple);
    for (const url of urls)
      expect(fs.existsSync(path.join(ROOT, "public", url))).toBe(true);
  });

  it("lists exactly those icons in its manifest", () => {
    const srcs = manifest.icons.map((i: { src: string }) => i.src).sort();
    expect(srcs).toEqual([icons.icon192, icons.icon512, icons.maskable].sort());
  });

  it("stays within its own scope", () => {
    expect(manifest.start_url).toBe("/hardpoint");
    expect(manifest.scope).toBe("/hardpoint");
  });
});
