import { readFileSync } from "node:fs";
import { MAX_DATA } from "../cloudSave";
import { CLOUD_SLUGS } from "../games";
import { PLAYER_TENANT } from "../link";

const rules = readFileSync("firestore.rules", "utf8");

describe("firestore.rules mirrors the account", () => {
  it("lists every cloud game, and no other", () => {
    const listed = /function cloudSlug\(slug\) \{\s*return slug in \[([^\]]*)\]/
      .exec(rules)?.[1]
      .split(",")
      .map((s) => s.trim().replace(/'/g, ""));
    expect(listed).toEqual([...CLOUD_SLUGS]);
  });

  it("takes as much as the game sends", () => {
    expect(rules).toContain(`d.data.size() <= ${MAX_DATA}`);
  });

  it("knows the players' pool", () => {
    expect(rules).toContain(`'${PLAYER_TENANT}'`);
  });
});
