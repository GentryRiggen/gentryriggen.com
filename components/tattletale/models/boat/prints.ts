import { dice } from "../../craft/detail";
import { drawPrints, PRINT } from "../../craft/prints";

/** Papers, decks and pictures for the boat: one sheet each, sixteen of them,
 * in the places of Gran's own, and then the pictures. */

type G = CanvasRenderingContext2D;

const PAGES = [
  "bunks",
  "washroom",
  "galley",
  "stores",
  "captain",
  "foyer",
  "saloon",
  "stripes",
  "wheelhouse",
  "deck",
  "checks",
  "chartroom",
  "compass",
  "saloonRug",
  "hexes",
  "quilt",
] as const;
export type BoatPrint = (typeof PAGES)[number];
export const boatPrint = (name: BoatPrint): number => PAGES.indexOf(name);
/** The sheet of pictures that only hang here. */
export const OWN_SHEET = PAGES.length + 2;

const N = PRINT;

function joined(g: G, x: number, y: number, r: number, draw: () => void): void {
  for (const dx of [-N, 0, N])
    for (const dy of [-N, 0, N]) {
      if (x + dx < -r || x + dx > N + r || y + dy < -r || y + dy > N + r)
        continue;
      g.save();
      g.translate(x + dx, y + dy);
      draw();
      g.restore();
    }
}

function wear(g: G, seed: number, much: number): void {
  const roll = dice(seed);
  for (let i = 0; i < 2400; i += 1) {
    g.fillStyle = `rgba(${roll() > 0.5 ? "255,248,230" : "14,10,16"},${roll() * much})`;
    g.fillRect(roll() * N, roll() * N, 1 + roll() * 2.4, 1 + roll() * 2.4);
  }
}

const fill = (g: G, c: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, N, N);
};

/** Boards, standing or lying, each a little its own colour. */
function planks(
  g: G,
  colors: readonly string[],
  many: number,
  seam: string,
  light: string,
  isFlat = false,
  seed = 3
): void {
  const roll = dice(seed);
  const w = N / many;
  g.save();
  if (isFlat) {
    g.translate(0, N);
    g.rotate(-Math.PI / 2);
  }
  for (let i = 0; i < many; i += 1) {
    g.fillStyle = colors[Math.floor(roll() * colors.length)];
    g.fillRect(i * w, 0, w, N);
    for (let k = 0; k < 9; k += 1) {
      g.strokeStyle = `rgba(20,10,8,${0.05 + roll() * 0.1})`;
      g.lineWidth = 1 + roll() * 2;
      const x = i * w + 5 + roll() * (w - 10);
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(
        x + roll() * 8 - 4,
        N * 0.3,
        x + roll() * 8 - 4,
        N * 0.7,
        x,
        N
      );
      g.stroke();
    }
    g.fillStyle = seam;
    g.fillRect(i * w - 2.5, 0, 5, N);
    g.fillStyle = light;
    g.fillRect(i * w + 3, 0, 2.5, N);
  }
  g.restore();
}

function star(g: G, r: number, points: number, inner = 0.42): void {
  g.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 ? r * inner : r;
    g.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  g.closePath();
  g.fill();
}

const DRAW: Record<Exclude<BoatPrint, "quilt">, (g: G) => void> = {
  /** Night-blue boards, and somebody has stencilled stars on them. */
  bunks(g) {
    planks(g, ["#2b4470", "#304b79", "#284069"], 7, "#1b2c4c", "#46639a");
    const roll = dice(12);
    for (let i = 0; i < 15; i += 1) {
      const [x, y] = [roll() * N, roll() * N];
      const r = 7 + roll() * 11;
      joined(g, x, y, 24, () => {
        g.fillStyle = i % 4 ? "#e6c680" : "#c9d2e6";
        g.rotate(roll() * 0.01);
        star(g, r, 5);
      });
    }
  },
  /** Fish scales, in every green there is. */
  washroom(g) {
    fill(g, "#e2eee6");
    const c = ["#a9d3c8", "#8cc2b8", "#bfe0d2", "#79b3ae", "#d6ebdd"];
    const roll = dice(8);
    const s = 64;
    for (let j = 8; j >= -1; j -= 1)
      for (let i = -1; i <= 8; i += 1) {
        const k = (((i + j * 3) % 8) + 8) % 8;
        const [x, y] = [i * s + (j % 2 ? s / 2 : 0), j * s];
        g.fillStyle = c[(k * 3 + ((j + 8) % 8) * 2) % c.length];
        g.beginPath();
        g.arc(x, y, s * 0.56, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = "#f4faf3";
        g.stroke();
        void roll;
      }
  },
  /** Butter yellow, with sardines. */
  galley(g) {
    fill(g, "#ecc873");
    for (let j = 0; j < 8; j += 1)
      for (let i = 0; i < 4; i += 1) {
        const [x, y] = [i * 128 + (j % 2) * 64 + 32, j * 64 + 32];
        joined(g, x, y, 50, () => {
          g.scale(j % 2 ? 1 : -1, 1);
          g.fillStyle = "#3f7d86";
          g.beginPath();
          g.ellipse(0, 0, 27, 9, 0, 0, 7);
          g.fill();
          g.beginPath();
          g.moveTo(22, 0);
          g.lineTo(39, -10);
          g.lineTo(34, 0);
          g.lineTo(39, 10);
          g.fill();
          g.fillStyle = "#f6e3b0";
          g.beginPath();
          g.arc(-17, -2, 2.6, 0, 7);
          g.fill();
          g.fillRect(-9, -6, 2.4, 12);
        });
      }
  },
  stores(g) {
    planks(
      g,
      ["#8c6a48", "#7c5c3f", "#987551", "#866244"],
      6,
      "#3c2a1e",
      "#ab8a63",
      true,
      21
    );
    const roll = dice(5);
    for (let i = 0; i < 12; i += 1) {
      g.fillStyle = "rgba(50,30,20,.5)";
      g.beginPath();
      g.ellipse(roll() * N, roll() * N, 9, 5, 0, 0, 7);
      g.fill();
    }
  },
  /** Oxblood, with an anchor in a laurel: he had it made. */
  captain(g) {
    fill(g, "#6a2230");
    for (let j = 0; j < 4; j += 1)
      for (let i = 0; i < 4; i += 1) {
        const [x, y] = [i * 128 + (j % 2) * 64 + 32, j * 128 + 64];
        joined(g, x, y, 60, () => {
          // A sheet is hung from its foot.
          g.scale(1, -1);
          g.strokeStyle = "#b8823f";
          g.fillStyle = "#b8823f";
          g.lineCap = "round";
          g.lineWidth = 5;
          g.beginPath();
          g.arc(0, -25, 6, 0, 7);
          g.moveTo(0, -18);
          g.lineTo(0, 22);
          g.moveTo(-11, -10);
          g.lineTo(11, -10);
          g.moveTo(-20, 6);
          g.quadraticCurveTo(-16, 24, 0, 24);
          g.quadraticCurveTo(16, 24, 20, 6);
          g.stroke();
          g.fillStyle = "#8b3a42";
          for (const s of [-1, 1])
            for (let k = 0; k < 4; k += 1) {
              g.beginPath();
              g.ellipse(s * (30 + k * 1.5), -24 + k * 15, 5, 10, s * 0.5, 0, 7);
              g.fill();
            }
        });
      }
  },
  /** Cream and sea green, in broad easy stripes. */
  foyer(g) {
    fill(g, "#f0dfbb");
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle = "#6fa79c";
      g.fillRect(i * 128 + 10, 0, 54, N);
      g.fillStyle = "#d9a24a";
      g.fillRect(i * 128 + 72, 0, 4, N);
      g.fillRect(i * 128 + 126, 0, 4, N);
    }
  },
  /** Peacock fans, edged in gold: the best room aboard. */
  saloon(g) {
    fill(g, "#0f4a52");
    const s = 128;
    for (let j = 5; j >= -1; j -= 1)
      for (let i = -1; i <= 4; i += 1) {
        const [x, y] = [i * s + (j % 2 ? s / 2 : 0), j * 102.4 + 30];
        for (const [r, c] of [
          [70, "#d6a64c"],
          [66, "#0f4f57"],
          [50, "#1b6a6c"],
          [46, "#0f4f57"],
          [30, "#d6a64c"],
          [27, "#1b6a6c"],
          [11, "#e6bd69"],
        ] as const) {
          g.fillStyle = c;
          g.beginPath();
          g.arc(x, y + 40, r, Math.PI, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = "rgba(214,166,76,.55)";
        g.lineWidth = 2;
        for (let k = 1; k < 8; k += 1) {
          const a = Math.PI + (k / 8) * Math.PI;
          g.beginPath();
          g.moveTo(x + Math.cos(a) * 30, y + 40 + Math.sin(a) * 30);
          g.lineTo(x + Math.cos(a) * 64, y + 40 + Math.sin(a) * 64);
          g.stroke();
        }
      }
  },
  /** Canvas for the awning. */
  stripes(g) {
    fill(g, "#f6ead2");
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle = "#d9583f";
      g.fillRect(i * 128, 0, 64, N);
      g.fillStyle = "rgba(120,40,30,.35)";
      g.fillRect(i * 128, 0, 3, N);
      g.fillRect(i * 128 + 61, 0, 3, N);
    }
  },
  wheelhouse(g) {
    planks(
      g,
      ["#a7623a", "#b56d41", "#9c5933", "#b06639"],
      8,
      "#5e2f1c",
      "#d08f5c",
      false,
      31
    );
  },
  /** Scrubbed planks, with pitch between them. */
  deck(g) {
    planks(
      g,
      ["#d8b485", "#cfa877", "#dfbf92", "#c9a172"],
      6,
      "#3a2b25",
      "#ecd3ab",
      true,
      14
    );
    const roll = dice(19);
    for (let j = 0; j < 6; j += 1) {
      const x = ((j * 0.37) % 1) * N;
      g.fillStyle = "#3a2b25";
      g.fillRect(x, j * (N / 6), 4, N / 6);
      g.fillStyle = "#8a6038";
      for (const o of [-12, 16])
        for (const k of [0.25, 0.75]) {
          g.beginPath();
          g.arc(x + o, (j + k) * (N / 6), 3.5, 0, 7);
          g.fill();
        }
      void roll;
    }
  },
  /** The purser's pride. */
  checks(g) {
    for (let j = 0; j < 4; j += 1)
      for (let i = 0; i < 4; i += 1) {
        g.fillStyle = (i + j) % 2 ? "#2d5a60" : "#efe0c0";
        g.fillRect(i * 128, j * 128, 128, 128);
        g.strokeStyle = (i + j) % 2 ? "#47787c" : "#d8c39a";
        g.lineWidth = 4;
        g.strokeRect(i * 128 + 9, j * 128 + 9, 110, 110);
      }
  },
  /** The sky at night, for finding the way by. */
  chartroom(g) {
    fill(g, "#1d2a55");
    const roll = dice(44);
    for (let i = 0; i < 130; i += 1) {
      g.fillStyle = `rgba(226,214,180,${0.25 + roll() * 0.5})`;
      const r = 1 + roll() * 2.2;
      g.fillRect(roll() * N, roll() * N, r, r);
    }
    g.strokeStyle = "rgba(216,178,98,.28)";
    g.lineWidth = 3;
    for (const r of [90, 180, 250]) {
      g.beginPath();
      g.arc(N / 2, N / 2, r, 0, 7);
      g.stroke();
    }
    // A plough, a teapot, a sausage dog and a pair of spectacles.
    const signs: (readonly [number, number])[][] = [
      [
        [40, 120],
        [92, 92],
        [140, 104],
        [180, 140],
        [176, 190],
        [236, 196],
        [246, 146],
        [180, 140],
      ],
      [
        [320, 90],
        [352, 60],
        [420, 62],
        [446, 92],
        [430, 140],
        [340, 142],
        [320, 90],
        [284, 76],
      ],
      [
        [60, 330],
        [84, 300],
        [110, 318],
        [220, 316],
        [246, 290],
        [220, 316],
        [218, 364],
        [112, 362],
        [110, 318],
      ],
      [
        [310, 380],
        [330, 346],
        [366, 352],
        [374, 392],
        [338, 410],
        [310, 380],
      ],
      [
        [374, 380],
        [404, 372],
        [424, 342],
        [462, 356],
        [462, 396],
        [424, 406],
        [404, 372],
      ],
    ];
    for (const s of signs) {
      g.strokeStyle = "rgba(222,184,106,.6)";
      g.lineWidth = 2.6;
      g.beginPath();
      s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      for (const [x, y] of s) {
        g.save();
        g.translate(x, y);
        g.fillStyle = "#f4dca0";
        star(g, 10, 4, 0.34);
        g.restore();
      }
    }
  },
  /** A rug with a compass on it: one whole sheet. */
  compass(g) {
    fill(g, "#1f3d63");
    g.strokeStyle = "#e6cf9c";
    g.lineWidth = 14;
    g.strokeRect(22, 22, N - 44, N - 44);
    g.lineWidth = 4;
    g.strokeRect(44, 44, N - 88, N - 88);
    g.translate(N / 2, N / 2);
    g.fillStyle = "#c8553d";
    g.rotate(Math.PI / 4);
    star(g, 150, 4, 0.3);
    g.rotate(-Math.PI / 4);
    g.fillStyle = "#eed9a8";
    star(g, 200, 4, 0.24);
    g.fillStyle = "#1f3d63";
    g.beginPath();
    g.arc(0, 0, 26, 0, 7);
    g.fill();
  },
  saloonRug(g) {
    fill(g, "#8e2f35");
    g.fillStyle = "#e0b25c";
    g.fillRect(0, 26, N, 9);
    g.fillRect(0, N - 35, N, 9);
    for (let i = 0; i < 4; i += 1) {
      const x = i * 128 + 64;
      for (const [r, c] of [
        [56, "#e0b25c"],
        [50, "#17545a"],
        [34, "#8e2f35"],
        [16, "#e0b25c"],
      ] as const) {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, N / 2, r, r * 2.6, 0, 0, 7);
        g.fill();
      }
    }
  },
  hexes(g) {
    fill(g, "#8fa6a2");
    const h = N / 8;
    const w = N / 8;
    for (let j = -1; j < 9; j += 1)
      for (let i = -1; i < 9; i += 1) {
        const [x, y] = [i * w + (((j % 2) + 2) % 2) * (w / 2), j * h];
        const isBlue = ((i % 4) + 4) % 4 === 1 && ((j % 4) + 4) % 4 === 1;
        g.fillStyle = isBlue ? "#3f7d86" : "#eef1e6";
        g.beginPath();
        for (let k = 0; k < 6; k += 1) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          g.lineTo(x + Math.cos(a) * w * 0.53, y + Math.sin(a) * w * 0.6);
        }
        g.fill();
      }
  },
};

const INK = "#2b1a1c";
const P = (g: G, c: string, d: string) => {
  g.fillStyle = c;
  g.fill(new Path2D(d));
};
const S = (g: G, c: string, w: number, d: string) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke(new Path2D(d));
};
const O = (g: G, c: string, x: number, y: number, r: number, ry = r) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, 7);
  g.fill();
};
const B = (g: G, c: string) => {
  g.fillStyle = c;
  g.fillRect(0, 0, 100, 100);
};

/** Nine pictures on a sheet, each on 0 to 100. */
const OWN = {
  /** The captain. Nobody has ever seen him and the pelican together. */
  captain(g: G) {
    B(g, "#3c5d6c");
    O(g, "#537a86", 50, 44, 38);
    P(
      g,
      "#f2e6d2",
      "M38 92Q34 66 42 50Q40 30 56 28Q72 30 70 48Q68 58 62 62Q68 78 62 96Z"
    );
    P(g, "#2b4a80", "M10 100Q14 76 36 72L50 90L64 72Q86 76 90 100Z");
    P(g, "#f6efe0", "M36 72L50 90L64 72L60 70L50 82L40 70Z");
    P(g, "#e0b04a", "M12 84L28 76L30 80L13 89ZM88 84L72 76L70 80L87 89Z");
    P(g, "#e9a23c", "M62 42L96 52Q92 60 78 62Q66 62 58 52Z");
    P(g, "#f4c468", "M62 42L96 52L60 49Z");
    O(g, INK, 60, 41, 3.2);
    O(g, "#fff", 61, 40, 1);
    P(g, "#f6efe0", "M36 30Q56 10 76 28L74 34L38 36Z");
    P(g, INK, "M37 31L75 28L78 36Q56 34 37 38Z");
    O(g, "#e0b04a", 57, 24, 4);
    for (const x of [40, 60]) O(g, "#e0b04a", x, 94, 2.4);
  },
  /** How to get there, and what for. */
  treasure(g: G) {
    B(g, "#e9d5a2");
    P(
      g,
      "#7fb0a4",
      "M0 0H100V22Q70 34 50 20T0 30ZM0 100V78Q30 66 54 80T100 74V100Z"
    );
    P(g, "#b9a25c", "M22 46Q34 32 54 38Q80 40 80 56Q76 70 52 66Q26 68 22 46Z");
    S(g, "#8a3a2c", 3, "M28 50Q40 42 48 52T68 50");
    S(g, "#c8402e", 5.5, "M64 44L76 56M76 44L64 56");
    P(g, "#4f7a4a", "M38 46L42 34L46 46Z");
    O(g, "#f6ead0", 84, 16, 9);
    S(g, INK, 2, "M84 8V24M76 16H92");
  },
  /** Knots, for somebody who has only ever needed the one. */
  knots(g: G) {
    B(g, "#2c5560");
    for (const [x, y, d] of [
      [26, 28, "M-18 8C-4 8 8-8 0-10C-10-12-10 10 4 8C10 7 14 4 18-2"],
      [74, 28, "M-18-4C0-16 14-2 2 4C-10 10-8-10 18 6"],
      [26, 74, "M-18 4C-10-14 6-14 6 0C6 12-8 10-6-2C-4-10 12-8 18 4"],
      [74, 74, "M-18 0C-8-14-2 14 4 0C8-10 12-4 18 0M-6-12C4-14 4 14-6 12"],
    ] as const) {
      g.save();
      g.translate(x, y);
      S(g, "#1d3b44", 9, d);
      S(g, "#eed9ac", 6, d);
      g.restore();
    }
  },
  /** Gran, aged ten, and the one that didn't get away. */
  catch(g: G) {
    B(g, "#e8b873");
    P(g, "#4f93a0", "M0 66H100V100H0Z");
    P(g, "#b5502c", "M20 92Q22 56 36 54Q50 56 50 92Z");
    O(g, "#f0c49a", 36, 42, 13);
    P(g, "#7a3f26", "M22 42Q22 24 38 26Q52 28 50 42Q44 32 36 33Q26 34 22 42Z");
    O(g, INK, 32, 43, 1.8);
    O(g, INK, 41, 43, 1.8);
    S(g, INK, 2, "M32 49Q37 53 42 48");
    S(g, "#7a3f26", 3, "M48 70L78 18");
    S(g, "#f6ead0", 1.6, "M78 18V50");
    P(
      g,
      "#3f7d86",
      "M70 52Q78 44 86 52Q92 62 78 70Q66 64 70 52ZM76 68L70 80H87L80 68Z"
    );
    O(g, "#fff", 76, 55, 3);
    O(g, INK, 76, 55, 1.6);
  },
  /** For those who would rather not know. */
  kraken(g: G) {
    B(g, "#20385c");
    P(g, "#e2735a", "M28 44Q28 14 50 14Q72 14 72 44Q72 60 50 62Q28 60 28 44Z");
    for (const s of [-1, 1]) {
      g.save();
      g.translate(50, 0);
      g.scale(s, 1);
      S(
        g,
        "#e2735a",
        8,
        "M6 56Q12 78 26 72Q34 66 28 60M14 54Q34 62 42 50Q46 40 38 38M3 58Q2 88 16 92"
      );
      g.restore();
      O(g, "#fff", 50 + s * 9, 42, 6);
      O(g, INK, 50 + s * 8, 43, 3.2);
    }
    S(g, INK, 2.4, "M44 53Q50 57 56 53");
    P(g, "#f2e6d2", "M36 24Q50 4 64 24L62 28H38Z");
  },
  /** The name of the boat, twice as wide as it is high. */
  name(g: G) {
    g.fillStyle = "#1c3352";
    g.fillRect(0, 0, 100, 100);
    g.fillStyle = "#f4dca6";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 10.4px Georgia, 'Times New Roman', serif";
    g.fillText("NOSY PARKER", 50, 50.7);
    O(g, "#d9583f", 6.5, 50, 2.2);
    O(g, "#d9583f", 93.5, 50, 2.2);
  },
  /** A face for the ship's clock, and for the telegraph. */
  telegraph(g: G) {
    B(g, "#f2e7cc");
    const c = ["#c8402e", "#e9a23c", "#3f7d86", "#4f7a4a", "#8a3f63"];
    for (let i = 0; i < 5; i += 1) {
      const a = Math.PI * (1.04 + i * 0.184);
      g.fillStyle = c[i];
      g.beginPath();
      g.moveTo(50, 58);
      g.arc(50, 58, 44, a, a + Math.PI * 0.172);
      g.fill();
    }
    O(g, "#f2e7cc", 50, 58, 22);
    P(g, INK, "M46 58L50 24L54 58Z");
    O(g, "#cfa14e", 50, 58, 7);
  },
  /** Blue water by day, with one small boat that has gone off the edge. */
  edge(g: G) {
    B(g, "#f2cf8e");
    P(g, "#3f7d86", "M0 46H74Q80 46 80 54V100H0Z");
    S(
      g,
      "#8fc4bc",
      3,
      "M6 56Q12 52 18 56T30 56T42 56T54 56T66 56M4 70Q12 66 20 70T36 70T52 70T68 70"
    );
    g.save();
    g.translate(86, 60);
    g.rotate(1.25);
    P(g, "#b5402e", "M-12 0H12Q9 8 0 8T-12 0Z");
    P(g, "#fbf0d9", "M-1-3V-22L11-3Z");
    g.restore();
    O(g, "#e2735a", 24, 22, 9);
  },
  /** Scones, in order of importance. */
  cakes(g: G) {
    B(g, "#d98a80");
    for (const [x, y, r] of [
      [50, 30, 16],
      [28, 66, 14],
      [72, 66, 14],
    ] as const) {
      O(g, "#f6ead0", x, y + r * 0.9, r * 1.5, r * 0.42);
      P(
        g,
        "#d9a45a",
        `M${x - r} ${y + r * 0.7}Q${x - r} ${y - r * 0.5} ${x} ${y - r * 0.5}T${x + r} ${y + r * 0.7}Z`
      );
      P(
        g,
        "#fbf4e4",
        `M${x - r} ${y + r * 0.25}H${x + r}V${y + r * 0.5}H${x - r}Z`
      );
      O(g, "#c8402e", x, y - r * 0.6, r * 0.34);
    }
  },
} satisfies Record<string, (g: G) => void>;

export type OwnPicture = keyof typeof OWN;
const NAMES = Object.keys(OWN) as OwnPicture[];

/** Its top left corner on the sheet, and how big a square it has. */
export function ownAt(name: OwnPicture): {
  u: number;
  v: number;
  size: number;
} {
  const i = NAMES.indexOf(name);
  return { u: (i % 3) / 3, v: Math.floor(i / 3) / 3, size: 1 / 3 };
}

export function drawBoatPrints(): HTMLCanvasElement[] {
  const theirs = drawPrints();
  const page = (draw: (g: G) => void) => {
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    draw(c.getContext("2d", { willReadFrequently: true })!);
    return c;
  };
  const own = PAGES.map((name, i) => {
    if (name === "quilt") return theirs[i];
    return page((g) => {
      g.save();
      DRAW[name](g);
      g.restore();
      wear(g, 140 + i, name === "washroom" || name === "hexes" ? 0.05 : 0.1);
    });
  });
  const pictures = page((g) => {
    const k = N / 3;
    NAMES.forEach((name, i) => {
      g.save();
      g.translate((i % 3) * k, Math.floor(i / 3) * k);
      g.beginPath();
      g.rect(0, 0, k, k);
      g.clip();
      g.scale(k / 100, k / 100);
      g.lineCap = "round";
      g.lineJoin = "round";
      OWN[name](g);
      g.restore();
    });
    wear(g, 177, 0.06);
  });
  return [...own, ...theirs.slice(PAGES.length), pictures];
}
