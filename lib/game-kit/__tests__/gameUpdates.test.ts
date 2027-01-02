import fs from "fs";
import path from "path";
import { GAMES } from "@/components/designs/design1/games";

/**
 * Every game is prompted to update only for its own releases: the page passes
 * its own `<GAME>_VERSION` to `useGameUpdate`, and its version.json route
 * serves the same constant. Walks the site's games list, so a new game cannot
 * forget either half (or wire another game's constant).
 */

const ROOT = path.join(__dirname, "../../..");

function read(file: string): string {
  return fs.readFileSync(path.join(ROOT, file), "utf8");
}

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "__tests__" ? [] : sourceFiles(full);
    }
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

/** The constant `file` imports from `@/lib/<id>/version`, or null. */
function versionImport(source: string, id: string): string[] {
  const match = source.match(
    new RegExp(`import \\{([^}]*)\\} from "@/lib/${id}/version";`)
  );
  return match ? match[1].split(",").map((name) => name.trim()) : [];
}

describe.each(GAMES.map((game) => [game.id, game] as const))(
  "%s updates on its own releases",
  (id, game) => {
    const versionSource = read(`lib/${id}/version.ts`);
    const constant = [
      ...versionSource.matchAll(/export const (\w+_VERSION) = "([^"]+)";/g),
    ].find((match) => match[2] === game.version)?.[1];

    it("has a <GAME>_VERSION constant", () => {
      expect(constant).toBeDefined();
    });

    it("serves that constant from /<slug>/version.json", () => {
      const route = read(`app/${id}/version.json/route.ts`);
      expect(versionImport(route, id)).toContain(constant);
      expect(route).toContain(`versionRoute(${constant})`);
      expect(route).toContain('export const dynamic = "force-static";');
    });

    it("passes that constant to useGameUpdate and shows <UpdatePill>", () => {
      const files = sourceFiles(path.join(ROOT, "components", id));
      const callers = files.filter((file) =>
        fs.readFileSync(file, "utf8").includes(`useGameUpdate("${id}"`)
      );
      // One for each of its pages, and each with the same constant.
      expect(callers).not.toHaveLength(0);
      for (const caller of callers) {
        const source = fs.readFileSync(caller, "utf8");
        const call = source.slice(source.indexOf(`useGameUpdate("${id}"`));
        const options = call.slice(0, call.indexOf("});"));
        expect(options).toContain(`version: ${constant},`);
        expect(versionImport(source, id)).toContain(constant);
      }
      expect(
        files.some((file) =>
          fs.readFileSync(file, "utf8").includes("<UpdatePill")
        )
      ).toBe(true);
    });

    it("uses no other update check", () => {
      for (const file of sourceFiles(path.join(ROOT, "components", id))) {
        const source = fs.readFileSync(file, "utf8");
        expect(source).not.toMatch(
          /components\/update\/use(UpdateCheck|ServiceWorkerUpdate|AppUpdate)/
        );
      }
    });
  }
);

describe("the main site", () => {
  it("has no update check", () => {
    const files = [
      path.join(ROOT, "app/page.tsx"),
      ...sourceFiles(path.join(ROOT, "components/designs")),
    ];
    for (const file of files) {
      const source = fs.readFileSync(file, "utf8");
      expect(source).not.toMatch(/useGameUpdate|UpdatePill|useUpdateCheck/);
    }
  });
});
