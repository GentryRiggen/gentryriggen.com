import { dice } from "./detail";
import { drawGallery, GALLERIES } from "./gallery";

/** Wallpapers, floors and rugs, printed by hand: one sheet each. */

export const PRINT = 512;

export type PrintName =
  | "pantry"
  | "kitchen"
  | "hall"
  | "living"
  | "bathroom"
  | "landing"
  | "bedroom"
  | "children"
  | "attic"
  | "boards"
  | "tiles"
  | "lino"
  | "rugRed"
  | "rugBlue"
  | "runner"
  | "quilt";

export const PRINTS: readonly PrintName[] = [
  "pantry",
  "kitchen",
  "hall",
  "living",
  "bathroom",
  "landing",
  "bedroom",
  "children",
  "attic",
  "boards",
  "tiles",
  "lino",
  "rugRed",
  "rugBlue",
  "runner",
  "quilt",
];

export const printOf = (name: PrintName): number => PRINTS.indexOf(name);
/** The pictures on the walls come after the papers. */
export const galleryOf = (sheet: number): number => PRINTS.length + sheet;

type G = CanvasRenderingContext2D;

/** Draws at a spot and wherever that runs over the edge, so sheets join. */
function around(g: G, x: number, y: number, r: number, draw: () => void): void {
  for (const dx of [-PRINT, 0, PRINT])
    for (const dy of [-PRINT, 0, PRINT]) {
      if (
        x + dx < -r ||
        x + dx > PRINT + r ||
        y + dy < -r ||
        y + dy > PRINT + r
      )
        continue;
      g.save();
      g.translate(x + dx, y + dy);
      draw();
      g.restore();
    }
}

const leaf = (g: G, long: number, wide: number) => {
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(wide, -long * 0.45, 0, -long);
  g.quadraticCurveTo(-wide, -long * 0.45, 0, 0);
  g.fill();
};

const flower = (
  g: G,
  r: number,
  petals: number,
  color: string,
  eye: string
) => {
  g.fillStyle = color;
  for (let i = 0; i < petals; i += 1) {
    g.save();
    g.rotate((i / petals) * Math.PI * 2);
    g.beginPath();
    g.ellipse(0, -r * 0.6, r * 0.34, r * 0.5, 0, 0, 7);
    g.fill();
    g.restore();
  }
  g.fillStyle = eye;
  g.beginPath();
  g.arc(0, 0, r * 0.26, 0, 7);
  g.fill();
};

/** Ink that didn't take evenly. */
function wear(g: G, seed: number, much: number): void {
  const roll = dice(seed);
  for (let i = 0; i < 2600; i += 1) {
    g.fillStyle = `rgba(${roll() > 0.5 ? "255,248,230" : "20,12,8"},${roll() * much})`;
    g.fillRect(
      roll() * PRINT,
      roll() * PRINT,
      1 + roll() * 2.4,
      1 + roll() * 2.4
    );
  }
}

const DRAW: Record<PrintName, (g: G) => void> = {
  pantry(g) {
    g.fillStyle = "#b9b48d";
    g.fillRect(0, 0, PRINT, PRINT);
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle = "#a29c72";
      g.fillRect(i * 64, 0, 30, PRINT);
      g.fillStyle = "#d3cda6";
      g.fillRect(i * 64 + 38, 0, 3, PRINT);
    }
  },
  kitchen(g) {
    g.fillStyle = "#d9b25c";
    g.fillRect(0, 0, PRINT, PRINT);
    for (let j = 0; j < 4; j += 1)
      for (let i = 0; i < 4; i += 1) {
        const [x, y] = [i * 128 + (j % 2) * 64 + 32, j * 128 + 64];
        around(g, x, y, 50, () => {
          g.fillStyle = "#b5502c";
          leaf(g, 44, 26);
          g.rotate(Math.PI);
          leaf(g, 44, 26);
          g.fillStyle = "#f0dca4";
          g.beginPath();
          g.arc(0, 0, 8, 0, 7);
          g.fill();
        });
        around(g, x + 64, y, 50, () => {
          g.strokeStyle = "#8f7a35";
          g.lineWidth = 4;
          g.beginPath();
          g.arc(0, 0, 15, 0, 7);
          g.stroke();
        });
      }
  },
  hall(g) {
    g.fillStyle = "#7c2f2c";
    g.fillRect(0, 0, PRINT, PRINT);
    for (let j = 0; j < 4; j += 1)
      for (let i = 0; i < 2; i += 1) {
        const [x, y] = [i * 256 + (j % 2) * 128 + 64, j * 128 + 64];
        around(g, x, y, 110, () => {
          for (const s of [-1, 1]) {
            g.save();
            g.scale(s, 1);
            g.strokeStyle = "#a9533f";
            g.lineWidth = 9;
            g.beginPath();
            g.moveTo(0, 62);
            g.bezierCurveTo(70, 40, 74, -20, 22, -36);
            g.bezierCurveTo(0, -42, -2, -14, 16, -8);
            g.stroke();
            g.fillStyle = "#b9654a";
            g.translate(34, 8);
            g.rotate(0.7);
            leaf(g, 44, 15);
            g.restore();
          }
          g.fillStyle = "#c98355";
          g.translate(0, -34);
          leaf(g, 40, 17);
        });
      }
  },
  living(g) {
    g.fillStyle = "#1f4a40";
    g.fillRect(0, 0, PRINT, PRINT);
    const roll = dice(4);
    for (let i = 0; i < 26; i += 1) {
      const [x, y] = [roll() * PRINT, roll() * PRINT];
      const a = roll() * 6.3;
      around(g, x, y, 90, () => {
        g.rotate(a);
        g.strokeStyle = "#4b7f5c";
        g.lineWidth = 3.5;
        g.beginPath();
        g.moveTo(0, 60);
        g.quadraticCurveTo(18, 0, 0, -58);
        g.stroke();
        for (let k = 0; k < 6; k += 1)
          for (const s of [-1, 1]) {
            g.save();
            g.translate(6 - Math.abs(k - 3) * 2, 44 - k * 17);
            g.rotate(s * (0.9 - k * 0.05));
            g.fillStyle = k % 2 ? "#3c6f52" : "#5d946a";
            leaf(g, 33, 11);
            g.restore();
          }
      });
    }
    for (let i = 0; i < 11; i += 1)
      around(g, roll() * PRINT, roll() * PRINT, 30, () =>
        flower(g, 21, 6, "#dfa27f", "#8d3f31")
      );
  },
  bathroom(g) {
    g.fillStyle = "#8db9b0";
    g.fillRect(0, 0, PRINT, PRINT);
    const roll = dice(9);
    for (let j = 0; j < 8; j += 1)
      for (let i = 0; i < 4; i += 1) {
        const v = Math.round((roll() - 0.5) * 12);
        g.fillStyle = `rgb(${150 + v},${194 + v},${184 + v})`;
        g.fillRect(i * 128 + (j % 2) * 64 + 3, j * 64 + 3, 122, 58);
        g.fillRect(i * 128 + (j % 2) * 64 + 3 - PRINT, j * 64 + 3, 122, 58);
        g.fillStyle = "rgba(255,255,255,.16)";
        g.fillRect(i * 128 + (j % 2) * 64 + 5, j * 64 + 5, 118, 7);
      }
  },
  landing(g) {
    g.fillStyle = "#6d5673";
    g.fillRect(0, 0, PRINT, PRINT);
    for (let j = 0; j < 8; j += 1)
      for (let i = 0; i < 8; i += 1)
        around(g, i * 64 + (j % 2) * 32 + 16, j * 64 + 32, 30, () => {
          g.fillStyle = "#4f3d57";
          g.fillRect(-1.5, 4, 3, 17);
          g.save();
          g.translate(0, 18);
          g.rotate(0.9);
          leaf(g, 15, 6);
          g.restore();
          flower(g, 11, 5, "#d6b9b4", "#a95f5b");
        });
  },
  bedroom(g) {
    g.fillStyle = "#c9908a";
    g.fillRect(0, 0, PRINT, PRINT);
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle = i % 2 ? "#d3a098" : "#bd817c";
      g.fillRect(i * 64, 0, 46, PRINT);
    }
    for (let j = 0; j < 4; j += 1)
      for (let i = 0; i < 4; i += 1)
        around(g, i * 128 + (j % 2) * 64 + 22, j * 128 + 60, 46, () => {
          g.fillStyle = "#5f7a5c";
          for (const s of [-1.1, 1.1, 2.6]) {
            g.save();
            g.rotate(s);
            leaf(g, 34, 12);
            g.restore();
          }
          flower(g, 23, 7, "#f1dccb", "#c26a5f");
          g.fillStyle = "#e3b3a4";
          g.beginPath();
          g.arc(0, 0, 9, 0, 7);
          g.fill();
        });
  },
  children(g) {
    g.fillStyle = "#274a73";
    g.fillRect(0, 0, PRINT, PRINT);
    const roll = dice(3);
    for (let i = 0; i < 30; i += 1) {
      const r = 5 + roll() * 15;
      around(g, roll() * PRINT, roll() * PRINT, 40, () => {
        g.rotate(roll());
        g.fillStyle = i % 4 ? "#e7c878" : "#8fb0c9";
        g.beginPath();
        for (let k = 0; k < 10; k += 1) {
          const a = (k / 10) * Math.PI * 2;
          const q = k % 2 ? r * 0.45 : r;
          g.lineTo(Math.sin(a) * q, -Math.cos(a) * q);
        }
        g.fill();
      });
    }
    for (let i = 0; i < 3; i += 1)
      around(g, 90 + i * 170, 120 + ((i * 190) % 400), 50, () => {
        g.fillStyle = "#f0dca0";
        g.beginPath();
        g.arc(0, 0, 32, 0, 7);
        g.fill();
        g.fillStyle = "#274a73";
        g.beginPath();
        g.arc(14, -8, 28, 0, 7);
        g.fill();
      });
  },
  attic(g) {
    const roll = dice(13);
    for (let i = 0; i < 8; i += 1) {
      const v = Math.round((roll() - 0.5) * 26);
      g.fillStyle = `rgb(${128 + v},${99 + v},${74 + v})`;
      g.fillRect(i * 64, 0, 64, PRINT);
      g.fillStyle = "rgba(30,18,10,.75)";
      g.fillRect(i * 64, 0, 4, PRINT);
      for (let k = 0; k < 16; k += 1) {
        g.strokeStyle = `rgba(60,38,22,${0.1 + roll() * 0.2})`;
        g.lineWidth = 1 + roll() * 2;
        const x = i * 64 + 8 + roll() * 50;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 5, 170, x - 5, 340, x, PRINT);
        g.stroke();
      }
      g.fillStyle = "#3a281b";
      for (const y of [40, 300])
        g.fillRect(i * 64 + 30, y + (i % 2) * 90, 4, 4);
    }
  },
  boards(g) {
    const roll = dice(17);
    for (let j = 0; j < 8; j += 1) {
      const v = Math.round((roll() - 0.5) * 30);
      g.fillStyle = `rgb(${150 + v},${103 + v},${66 + v})`;
      g.fillRect(0, j * 64, PRINT, 64);
      for (let k = 0; k < 14; k += 1) {
        g.strokeStyle = `rgba(70,38,18,${0.08 + roll() * 0.2})`;
        g.lineWidth = 1 + roll() * 2;
        const y = j * 64 + 6 + roll() * 54;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(170, y + 5, 340, y - 5, PRINT, y);
        g.stroke();
      }
      g.fillStyle = "rgba(25,12,6,.85)";
      g.fillRect(0, j * 64, PRINT, 3);
      g.fillRect(Math.floor(roll() * 7) * 73, j * 64, 3, 64);
    }
  },
  tiles(g) {
    for (let j = 0; j < 8; j += 1)
      for (let i = 0; i < 8; i += 1) {
        g.fillStyle = (i + j) % 2 ? "#e2dccb" : "#3b5a60";
        g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);
      }
  },
  lino(g) {
    for (let j = 0; j < 4; j += 1)
      for (let i = 0; i < 4; i += 1) {
        g.fillStyle = (i + j) % 2 ? "#e0cfa6" : "#9c4630";
        g.fillRect(i * 128, j * 128, 128, 128);
        g.fillStyle = (i + j) % 2 ? "#cdb88a" : "#87381f";
        g.fillRect(i * 128 + 52, j * 128 + 52, 24, 24);
      }
  },
  rugRed(g) {
    rug(g, "#8d2f2a", "#e0b070", "#28384f", "#d98d55");
  },
  rugBlue(g) {
    rug(g, "#2c4b66", "#e2cfa0", "#8c3b31", "#7fa39a");
  },
  runner(g) {
    g.fillStyle = "#7d2a2a";
    g.fillRect(0, 0, PRINT, PRINT);
    for (const x of [0, PRINT - 60]) {
      g.fillStyle = "#d9a860";
      g.fillRect(x + 14, 0, 9, PRINT);
      g.fillRect(x + 36, 0, 9, PRINT);
    }
  },
  quilt(g) {
    const colors = [
      "#c55b43",
      "#e5bd68",
      "#40706a",
      "#ecdcba",
      "#6a7fa0",
      "#a2486a",
    ];
    const roll = dice(23);
    for (let j = 0; j < 6; j += 1)
      for (let i = 0; i < 6; i += 1) {
        const [x, y, s] = [(i * PRINT) / 6, (j * PRINT) / 6, PRINT / 6];
        g.fillStyle = colors[Math.floor(roll() * 6)];
        g.fillRect(x, y, s, s);
        g.fillStyle = colors[Math.floor(roll() * 6)];
        g.beginPath();
        g.moveTo(x, y + s);
        g.lineTo(x + s, y + s);
        g.lineTo(x + s, y);
        g.fill();
        g.setLineDash([7, 6]);
        g.strokeStyle = "rgba(255,246,225,.75)";
        g.lineWidth = 2;
        g.strokeRect(x + 5, y + 5, s - 10, s - 10);
      }
  },
};

/** A rug on its whole sheet, border and all. */
function rug(
  g: G,
  ground: string,
  line: string,
  deep: string,
  warm: string
): void {
  g.fillStyle = deep;
  g.fillRect(0, 0, PRINT, PRINT);
  g.fillStyle = line;
  g.fillRect(18, 18, PRINT - 36, PRINT - 36);
  g.fillStyle = ground;
  g.fillRect(28, 28, PRINT - 56, PRINT - 56);
  g.fillStyle = warm;
  for (let i = 0; i < 12; i += 1)
    for (const [x, y] of [
      [54 + i * 36.7, 50],
      [54 + i * 36.7, PRINT - 50],
      [50, 54 + i * 36.7],
      [PRINT - 50, 54 + i * 36.7],
    ]) {
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.fillRect(-8, -8, 16, 16);
      g.restore();
    }
  g.strokeStyle = line;
  g.lineWidth = 5;
  g.strokeRect(78, 78, PRINT - 156, PRINT - 156);
  for (const [r, c] of [
    [150, deep],
    [126, line],
    [114, ground],
    [74, warm],
    [48, deep],
    [22, line],
  ] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(PRINT / 2, PRINT / 2 - r);
    g.lineTo(PRINT / 2 + r, PRINT / 2);
    g.lineTo(PRINT / 2, PRINT / 2 + r);
    g.lineTo(PRINT / 2 - r, PRINT / 2);
    g.fill();
  }
}

export function drawPrints(): HTMLCanvasElement[] {
  const page = (draw: (g: G) => void) => {
    const c = document.createElement("canvas");
    c.width = PRINT;
    c.height = PRINT;
    draw(c.getContext("2d", { willReadFrequently: true })!);
    return c;
  };
  return [
    ...PRINTS.map((name, i) =>
      page((g) => {
        DRAW[name](g);
        wear(g, 40 + i, name === "bathroom" || name === "tiles" ? 0.05 : 0.12);
      })
    ),
    ...Array.from({ length: GALLERIES }, (_, i) =>
      page((g) => {
        drawGallery(g, i, PRINT);
        wear(g, 90 + i, 0.07);
      })
    ),
  ];
}
