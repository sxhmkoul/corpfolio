// node scripts/art/export.mjs <rawdir> <outdir> <names,comma> : grey WebPs at 1600 and 800
import { mkdirSync, statSync, readdirSync } from "node:fs";
import { grade } from "./grade.mjs";
import sharp from "sharp";
const [raw, out, names] = [process.argv[2], process.argv[3], process.argv[4].split(",")];
mkdirSync(out, { recursive: true });
for (const n of names)
  for (const tone of [0, 1])
    for (const light of [0, 1]) {
      const { g, size } = grade(raw, n, tone, light, tone ? 1 : 1.12);
      const b = Buffer.alloc(size * size);
      for (let i = 0; i < b.length; i++) b[i] = Math.round(Math.min(1, Math.max(0, g[i])) * 255);
      for (const w of [1600, 800])
        await sharp(b, { raw: { width: size, height: size, channels: 1 } })
          .resize(w, w, { kernel: "lanczos3" })
          .webp({ quality: w === 1600 ? 80 : 78, effort: 6, smartSubsample: true })
          .toFile(`${out}/${n}-${tone ? "pale" : "dark"}-${light ? "fill" : "key"}-${w}.webp`);
    }
for (const n of names) {
  // The editor's small picture of it: both lamps at once.
  const [key, fill] = await Promise.all(
    ["key", "fill"].map((l) => sharp(`${out}/${n}-dark-${l}-800.webp`).resize(240, 240).greyscale().toBuffer()),
  );
  await sharp(key)
    .composite([{ input: await sharp(fill).linear(0.6, 0).toBuffer(), blend: "screen" }])
    .webp({ quality: 72 })
    .toFile(`${out}/${n}-thumb.webp`);
}
const files = readdirSync(out).map((f) => [f, statSync(`${out}/${f}`).size]);
console.log(
  files.length,
  "files",
  (files.reduce((a, [, s]) => a + s, 0) / 1e6).toFixed(2),
  "MB; largest",
  files.sort((a, b) => b[1] - a[1]).slice(0, 3),
);
