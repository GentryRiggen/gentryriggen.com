import { existsSync } from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import { COMMANDER_IDS } from "@/lib/hardpoint/commander/commanders";
import { fallPictures } from "../EjectFall";
import WalkerFall from "../WalkerFall";

describe("a Walker's fall", () => {
  it("has its pictures for every commander and every faction you play", () => {
    const everyone = [
      ...COMMANDER_IDS,
      ...FACTION_IDS.map((f) => `you-${f}` as const),
    ];
    for (const who of everyone)
      for (const src of fallPictures(who))
        expect([
          src,
          existsSync(path.join(process.cwd(), "public", src)),
        ]).toEqual([src, true]);
  });

  it("never holds up the result when it can't be drawn", async () => {
    const onDone = jest.fn();
    render(<WalkerFall fall="eject" who="rattle" neon="" onDone={onDone} />);
    expect(screen.getByTestId("hp-fall")).toBeInTheDocument();
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it("falls back to the ejection when the 3D can't start", async () => {
    const onDone = jest.fn();
    render(<WalkerFall fall="cut" who="rattle" neon="" onDone={onDone} />);
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1), {
      timeout: 4000,
    });
  });
});
