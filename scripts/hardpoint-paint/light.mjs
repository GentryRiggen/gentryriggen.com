// Picture work done after painting: a Walker cut off its green screen, a
// side's light, a powered-down Walker. Every picture keeps its alpha.
import sharp from "sharp";

const rgb2hsv = (r, g, b) => {
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d + 6) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return [h * 60, mx ? d / mx : 0, mx];
};
const hsv2rgb = (h, s, v) => {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)];
};
const hueOf = (hex) =>
  rgb2hsv(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))[0];

/** Runs `each(data, i)` over every pixel, RGBA. */
async function perPixel(input, each) {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) each(data, i);
  return sharp(data, { raw: info }).png().toBuffer();
}

/** Green screen to alpha, with the green spill taken off the edges. */
export function keyGreen(input) {
  return perPixel(input, (d, i) => {
    const m = Math.max(d[i], d[i + 2]);
    const spill = d[i + 1] - m;
    d[i + 3] = Math.round(
      255 * (1 - Math.min(1, Math.max(0, (spill - 20) / 90)))
    );
    d[i + 1] = Math.min(d[i + 1], m + 8);
  });
}

/** Magenta is painted as the stand-in light; this turns it into `hex`. */
const KEY_HUE = 300;
/** How far from magenta the painted light drifts: pink-red seams too. */
const KEY_WIDTH = 64;
export function relight(input, hex) {
  const to = hueOf(hex);
  return perPixel(input, (d, i) => {
    const [h, s, v] = rgb2hsv(d[i], d[i + 1], d[i + 2]);
    const off = Math.abs(((h - KEY_HUE + 540) % 360) - 180);
    if (off > KEY_WIDTH || s < 0.06) return;
    // Full turn inside the key, fading out at its edges. The glow's pale
    // bloom on the armour (0.73.0) is magenta too, so a faint tint turns.
    const w =
      Math.min(1, (KEY_WIDTH - off) / 14) * Math.min(1, (s - 0.06) / 0.12);
    const [r, g, b] = hsv2rgb(to, s, v);
    d[i] += (r - d[i]) * w;
    d[i + 1] += (g - d[i + 1]) * w;
    d[i + 2] += (b - d[i + 2]) * w;
  });
}

/** The same picture with its lights out: darker, and the light gone grey. */
export function powerDown(input) {
  return perPixel(input, (d, i) => {
    const [h, s, v] = rgb2hsv(d[i], d[i + 1], d[i + 2]);
    const glow = s > 0.35 && v > 140 ? Math.min(1, (v - 140) / 80) : 0;
    const rgb = hsv2rgb(h, s * (1 - 0.85 * glow), v * (0.5 - 0.25 * glow));
    d[i] = rgb[0];
    d[i + 1] = rgb[1];
    d[i + 2] = rgb[2];
  });
}
