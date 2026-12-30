import fs from "fs";
import path from "path";
import { metadata } from "@/app/dunno/parent/page";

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
    ...["Api", "Clips", "Review", "Session", "Words"].map(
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
