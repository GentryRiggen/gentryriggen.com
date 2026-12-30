import fs from "fs";
import path from "path";
import { metadata, viewport } from "@/app/dunno/parent/page";
import { DUNNO_PARENT_THEME_COLORS } from "@/lib/theme/themeScript";
import { BEHIND, PAGE } from "../look";

jest.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ variable: "font" }),
}));

describe("the page", () => {
  const ROOT = path.join(__dirname, "../../../..");
  const own = [
    ...fs
      .readdirSync(path.join(ROOT, "components/quiz/parent"))
      .filter((name) => /\.tsx?$/.test(name))
      .map((name) => `components/quiz/parent/${name}`),
    ...["Api", "Clips", "Review", "Session", "Today", "Try", "Words"].map(
      (name) => `lib/quiz/client/parent${name}.ts`
    ),
  ];
  it("is found only by being told the address, and can't be framed", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    const { hosting } = JSON.parse(
      fs.readFileSync(path.join(ROOT, "firebase.json"), "utf8")
    );
    const site = [hosting]
      .flat()
      .find(({ headers }) =>
        headers?.some(({ source }: { source: string }) => source === "/admin")
      );
    for (const source of ["/dunno/parent", "/dunno/parent.html"]) {
      const { headers } = site.headers.find(
        (one: { source: string }) => one.source === source
      );
      expect(headers).toEqual(
        expect.arrayContaining([
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ])
      );
    }
  });

  it("is a home-screen app of its own, with its own icon", () => {
    expect(metadata.manifest).toBe("/dunno-parent.webmanifest");
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, `public${metadata.manifest}`), "utf8")
    );
    expect(manifest).toMatchObject({
      id: "/dunno/parent",
      start_url: "/dunno/parent",
      scope: "/dunno/parent",
      display: "standalone",
    });
    const { icon, apple } = metadata.icons as {
      icon: { url: string }[];
      apple: { url: string };
    };
    const icons = [
      ...icon.map(({ url }) => url),
      apple.url,
      ...manifest.icons.map(({ src }: { src: string }) => src),
    ];
    expect(icons).toHaveLength(7);
    for (const url of icons) {
      expect(url).toMatch(/^\/dunno-parent-icons\//);
      expect(fs.existsSync(path.join(ROOT, "public", url))).toBe(true);
    }
    expect(metadata.appleWebApp).toMatchObject({
      capable: true,
      statusBarStyle: "default",
    });
    // The root layout's own is see-through, and has to be replaced.
    expect(metadata.other).toMatchObject({
      "apple-mobile-web-app-status-bar-style": "default",
    });
    expect(viewport.viewportFit).toBe("cover");
  });

  it("has one colour for the page, the status bar and what is behind", () => {
    const { light, dark } = DUNNO_PARENT_THEME_COLORS;
    expect(PAGE).toContain(`bg-[${light}] `);
    expect(PAGE).toContain(`dark:bg-[${dark}] `);
    expect(BEHIND).toEqual([`bg-[${light}]!`, `dark:bg-[${dark}]!`]);
  });

  it("tells an open one about a new version, and never an old answer", () => {
    const route = "app/dunno/parent/version.json/route.ts";
    expect(fs.readFileSync(path.join(ROOT, route), "utf8")).toContain(
      "versionRoute(PARENT_VERSION)"
    );
    const firebase = fs.readFileSync(path.join(ROOT, "firebase.json"), "utf8");
    const { headers } = [JSON.parse(firebase).hosting]
      .flat()
      .find(({ headers }) =>
        headers?.some(({ source }: { source: string }) => source === "/admin")
      );
    for (const source of [
      "/dunno/parent/version.json",
      "/dunno-parent.webmanifest",
      "/dunno-parent-icons/**",
    ]) {
      expect(headers).toContainEqual({
        source,
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      });
    }
  });

  it("keeps nothing on the device and counts nothing", () => {
    for (const file of own) {
      const source = fs.readFileSync(path.join(ROOT, file), "utf8");
      expect(source).not.toMatch(
        /localStorage|sessionStorage|indexedDB|\.cookie|caches\.|trackGame|dangerouslySetInnerHTML|console\./
      );
    }
  });

  it("brings along no questions, no answers and nothing that judges", () => {
    for (const file of own) {
      const source = fs.readFileSync(path.join(ROOT, file), "utf8");
      expect(source).not.toMatch(
        /import (?!type\b)[^;]*(quiz|\.\.)\/(curriculum|judge|round|types)\b/
      );
    }
  });
});
