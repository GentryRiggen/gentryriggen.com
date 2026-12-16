import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { arenaArt, stageArt, titleArt } from "../art/art";
import { drawArena, drawStage, drawTitle } from "./models/walkers.js";

/**
 * Draws your Walker's pictures on this device (0.43.0), as
 * scripts/hardpoint-art does, wearing a trophy: every mix can't ship as
 * files. Its own chunk, loaded only when there are pictures to draw.
 */

export interface OwnWalker {
  faction: FactionId;
  stage: WalkerStageId;
  trophy: CommanderId;
}

/** A shipped picture's address, and the one to show in its place. */
export type OwnPicture = [src: string, picture: Blob];

/** Sharp enough, and easy on an older iPad's memory. */
const DPR = 1.6;

/** The matchup's pictures fade to black at the edges, like the shipped. */
function fadeEdges(source: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = source;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return source;
  ctx.drawImage(source, 0, 0);
  const across = ctx.createLinearGradient(0, 0, w, 0);
  const down = ctx.createLinearGradient(0, 0, 0, h);
  for (const [fade, from, to] of [
    [across, 0.1, 0.9],
    [down, 0.07, 0.86],
  ] as const) {
    fade.addColorStop(0, "#000");
    fade.addColorStop(from, "rgba(0,0,0,0)");
    fade.addColorStop(to, "rgba(0,0,0,0)");
    fade.addColorStop(1, "#000");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  }
  return canvas;
}

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No picture"))),
      // Safari can't write WebP, and a PNG is ten times the size.
      "image/jpeg",
      0.9
    )
  );

/** Lets the screen breathe between pictures. */
const pause = () => new Promise((resolve) => window.setTimeout(resolve, 60));

interface Job {
  src: string;
  draw: () => ReturnType<typeof drawStage>;
  isFaded: boolean;
}

async function drawAll(jobs: readonly Job[]): Promise<OwnPicture[]> {
  const pictures: OwnPicture[] = [];
  for (const { src, draw, isFaded } of jobs) {
    await pause();
    const shot = draw();
    try {
      const canvas = shot.r.domElement;
      pictures.push([src, await toBlob(isFaded ? fadeEdges(canvas) : canvas)]);
    } finally {
      shot.dispose();
    }
  }
  return pictures;
}

/** The Walker facing you, lit and dark: the matchup's two pictures. */
const stageJobs = ({ faction, stage, trophy }: OwnWalker): Job[] => {
  const who = `you-${faction}` as const;
  return [true, false].map((isLit) => ({
    // The shipped picture's own address, whoever's is showing for it.
    src: stageArt(`them-${faction}`, isLit, stage),
    draw: () => drawStage({ who, isLit, stage, trophy, dpr: DPR }),
    isFaded: true,
  }));
};

/** A duel opponent's Walker (0.48.0), as their shared deck says it looks. */
export const drawTheirPictures = (walker: OwnWalker) =>
  drawAll(stageJobs(walker));

export async function drawOwnPictures({
  faction,
  stage,
  trophy,
}: OwnWalker): Promise<OwnPicture[]> {
  const you = `you-${faction}` as const;
  const isWideFirst = window.innerWidth > window.innerHeight;
  const base = { faction, stage, trophy, dpr: DPR };
  const jobs = [
    ...[isWideFirst, !isWideFirst].map((isWide) => ({
      src: titleArt(faction, isWide, stage),
      draw: () => drawTitle({ ...base, isWide }),
      isFaded: false,
    })),
    ...[true, false].map((isLit) => ({
      src: stageArt(you, isLit, stage),
      draw: () => drawStage({ ...base, who: you, isLit }),
      isFaded: true,
    })),
    {
      src: arenaArt(you, stage),
      draw: () => drawArena({ ...base, who: you }),
      isFaded: false,
    },
  ];
  return drawAll(jobs);
}
