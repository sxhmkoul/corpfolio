import { readFileSync } from "node:fs";
import sharp from "sharp";
export const load = (dir, n, tone, light) => {
  const b = readFileSync(`${dir}/${n}-${tone}-${light}.f32`);
  const f = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  return { f, size: Math.sqrt(f.length / 2) };
};
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Grey levels 0..1, already in screen gamma. Dark scenes fade to 0 at the frame, pale ones to 1. */
export function grade(dir, n, tone, light, expose = 1) {
  const { f, size } = load(dir, n, tone, light);
  const g = new Float32Array(size * size);
  const white = 1;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x,
        L = f[i * 2],
        M = f[i * 2 + 1];
      const u = (x / size) * 2 - 1,
        v = (y / size) * 2 - 1;
      const edge = 1 - smooth(0.45, 0.98, Math.hypot(u, (v - 0.12) * 1.02));
      if (tone === 0) {
        const k = L * expose * (light ? 1.15 : 1);
        let s = (k * (2.51 * k + 0.03)) / (k * (2.43 * k + 0.59) + 0.14);
        s = Math.min(1, s) ** (1 / 2.2);
        s = Math.max(0, (s - 0.035) / 0.965);
        const keep = M + (1 - M) * edge;
        g[i] = s * keep;
      } else {
        let s = Math.min(1, L / white) ** (1 / 2.2);
        const keep = M + (1 - M) * edge;
        g[i] = 1 - (1 - s) * keep;
      }
    }
  return { g, size };
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const screen = (a, b) => a + b - a * b;
export async function comp(dir, n, pal, w = 500, mix = [1, 1]) {
  const [bg, ink, acc] = [pal.bg, pal.ink, pal.accent].map(hex);
  const dark = bg[0] * 0.3 + bg[1] * 0.59 + bg[2] * 0.11 < 0.5;
  const t = dark ? 0 : 1;
  const A = grade(dir, n, t, 0),
    B = grade(dir, n, t, 1),
    s = A.size;
  const o = Buffer.alloc(s * s * 3);
  for (let i = 0; i < s * s; i++)
    for (let c = 0; c < 3; c++) {
      let v = bg[c];
      if (dark) {
        v = screen(v, A.g[i] * ink[c] * mix[0]);
        v = screen(v, B.g[i] * acc[c] * mix[1]);
      } else {
        v *= screen(A.g[i], ink[c] * 0.0 + ink[c]) * mix[0] + 1 - mix[0];
        v *= screen(B.g[i], acc[c]) * mix[1] + 1 - mix[1];
      }
      o[i * 3 + c] = Math.round(Math.min(1, v) * 255);
    }
  return sharp(o, { raw: { width: s, height: s, channels: 3 } })
    .resize(w)
    .png()
    .toBuffer();
}
export const PAL = {
  ink: { bg: "#10151c", ink: "#e9edf2", accent: "#8fb8ff" },
  navy: { bg: "#0e1f3d", ink: "#e8edf5", accent: "#f2c14e" },
  forest: { bg: "#0f3d33", ink: "#eaf0ec", accent: "#e9b44c" },
  oxblood: { bg: "#3a0f16", ink: "#f6e9e7", accent: "#f0b8a0" },
  plum: { bg: "#241a2e", ink: "#efe9f3", accent: "#c9a7ea" },
  cobalt: { bg: "#14349c", ink: "#ffffff", accent: "#ffd84d" },
  white: { bg: "#ffffff", ink: "#111111", accent: "#0b3d91" },
  chalk: { bg: "#f1f4f3", ink: "#14201b", accent: "#1c6650" },
  steel: { bg: "#dfe5ea", ink: "#17212b", accent: "#0b4f7a" },
  stone: { bg: "#e4e2de", ink: "#1c1b1a", accent: "#7d1a22" },
  butter: { bg: "#f2cf5b", ink: "#17150d", accent: "#17150d" },
  sage: { bg: "#d5e0d1", ink: "#17241a", accent: "#2a5732" },
};
export async function sheet(file, dir, rows, w = 420) {
  const cells = [];
  for (let y = 0; y < rows.length; y++)
    for (let x = 0; x < rows[y].length; x++) {
      const [n, p, m] = rows[y][x];
      cells.push({ input: await comp(dir, n, PAL[p], w, m), left: x * w, top: y * w });
    }
  await sharp({
    create: {
      width: w * Math.max(...rows.map((r) => r.length)),
      height: w * rows.length,
      channels: 3,
      background: "#888",
    },
  })
    .composite(cells)
    .png()
    .toFile(file);
}
if (process.argv[1]?.endsWith("grade.mjs"))
  await sheet(process.argv[2], process.argv[3], JSON.parse(process.argv[4]), +(process.argv[5] ?? 420));
