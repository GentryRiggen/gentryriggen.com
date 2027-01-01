import { readFileSync } from "node:fs";
import { join } from "node:path";

interface Header {
  key: string;
  value: string;
}

interface Hosting {
  target: string;
  public: string;
  headers: { source: string; headers: Header[] }[];
  redirects?: { source: string; destination: string; type: number }[];
}

const firebaseJson = JSON.parse(
  readFileSync(join(process.cwd(), "firebase.json"), "utf8")
) as { hosting: Hosting[] };

const rc = JSON.parse(
  readFileSync(join(process.cwd(), ".firebaserc"), "utf8")
) as { targets: Record<string, { hosting: Record<string, string[]> }> };

function target(name: string): Hosting {
  const site = firebaseJson.hosting.find((h) => h.target === name);
  if (!site) throw new Error(`no ${name} hosting target`);
  return site;
}

function headersFor(site: Hosting, source: string): Header[] {
  const rule = site.headers.find((h) => h.source === source);
  if (!rule) throw new Error(`no headers for ${source}`);
  return rule.headers;
}

describe("Hosting targets", () => {
  it("deploys one site, the main one, from out/", () => {
    expect(firebaseJson.hosting.map((h) => h.target)).toEqual(["main"]);
    expect(target("main").public).toBe("out");
    expect(rc.targets.gentryriggen.hosting).toEqual({
      main: ["gentryriggen"],
    });
  });
});

describe("Hardpoint redirects", () => {
  it("sends the old /broadside name to /hardpoint", () => {
    const redirects = (
      target("main") as unknown as {
        redirects: { source: string; destination: string }[];
      }
    ).redirects;
    for (const source of ["/broadside", "/broadside/**"]) {
      expect(redirects).toContainEqual(
        expect.objectContaining({ source, destination: "/hardpoint" })
      );
    }
    for (const r of redirects) expect(r.source).not.toBe(r.destination);
  });
});

describe("Hardpoint caching", () => {
  it.each([
    "/hardpoint",
    "/hardpoint.html",
    "/hardpoint/versions",
    "/hardpoint/versions.html",
    "/hardpoint.webmanifest",
    "/hardpoint/version.json",
    "/hardpoint-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/hardpoint-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("retired games", () => {
  it.each(["/flamelings", "/ever-onward", "/little-machines"])(
    "%s goes to the home page",
    (source) => {
      expect(target("main").redirects).toContainEqual({
        source,
        destination: "/",
        type: 302,
      });
    }
  );

  it("revalidates the worker that cleans up after Flamelings", () => {
    expect(headersFor(target("main"), "/flamelings-sw.js")).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });
});

describe("Wingworks caching", () => {
  it.each([
    "/wingworks",
    "/wingworks.html",
    "/wingworks/versions",
    "/wingworks/versions.html",
    "/wingworks.webmanifest",
    "/wingworks/version.json",
    "/wingworks-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/wingworks-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Bug Safari caching", () => {
  it.each([
    "/bug-safari",
    "/bug-safari.html",
    "/bug-safari/versions",
    "/bug-safari/versions.html",
    "/bug-safari-sw.js",
    "/bug-safari.webmanifest",
    "/bug-safari/version.json",
    "/bug-safari-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/bug-safari-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Tide's Out caching", () => {
  it.each([
    "/tides-out",
    "/tides-out.html",
    "/tides-out/versions",
    "/tides-out/versions.html",
    "/tides-out-sw.js",
    "/tides-out.webmanifest",
    "/tides-out/version.json",
    "/tides-out-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/tides-out-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Games console caching", () => {
  it.each([
    "/games",
    "/games.html",
    "/games.webmanifest",
    "/games/version.json",
    "/games/releases.json",
    "/games-icons/**",
  ])("%s is revalidated, so a release shows at once", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/games-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Tattletale caching", () => {
  it.each([
    "/tattletale",
    "/tattletale.html",
    "/tattletale/versions",
    "/tattletale/versions.html",
    "/tattletale.webmanifest",
    "/tattletale/version.json",
    "/tattletale-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/tattletale-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Floodgate caching", () => {
  it.each([
    "/floodgate",
    "/floodgate.html",
    "/floodgate/versions",
    "/floodgate/versions.html",
    "/floodgate-sw.js",
    "/floodgate.webmanifest",
    "/floodgate/version.json",
    "/floodgate-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/floodgate-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Shipwreck caching", () => {
  it.each([
    "/shipwreck",
    "/shipwreck.html",
    "/shipwreck/versions",
    "/shipwreck/versions.html",
    "/shipwreck-sw.js",
    "/shipwreck.webmanifest",
    "/shipwreck/version.json",
    "/shipwreck-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/shipwreck-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Planet Smasher caching", () => {
  it.each([
    "/planet-smasher",
    "/planet-smasher.html",
    "/planet-smasher/versions",
    "/planet-smasher/versions.html",
    "/planet-smasher-sw.js",
    "/planet-smasher.webmanifest",
    "/planet-smasher/version.json",
    "/planet-smasher/textures/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it("lists the textures rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/planet-smasher/textures/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});

describe("Dunno", () => {
  it.each([
    "/dunno",
    "/dunno.html",
    "/dunno.webmanifest",
    "/dunno/version.json",
    "/dunno-icons/**",
  ])("%s is revalidated, so deploys land", (source) => {
    expect(headersFor(target("main"), source)).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
  });

  it.each(["/dunno", "/dunno.html"])(
    "%s can't be framed and isn't indexed",
    (source) => {
      expect(headersFor(target("main"), source)).toEqual(
        expect.arrayContaining([
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ])
      );
    }
  );

  it("lists the icons rule after the year-long image rule so it wins", () => {
    const sources = target("main").headers.map((h) => h.source);
    expect(sources.indexOf("/dunno-icons/**")).toBeGreaterThan(
      sources.findIndex((s) => s.startsWith("**/*.@("))
    );
  });
});
