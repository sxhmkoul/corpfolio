// node scripts/art/pack.mjs <name> <stepsdir> <outdir> <size,comma> <quality>
// Packs the steps from move.mjs into one file per tone and size, so a page asks for a movement once. The file is a
// 32-bit count, the byte length of each picture, then the WebPs in order. In each, the key lamp stands on the fill lamp.
import { readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const [name, dir, out, sizes, quality] = process.argv.slice(2);
for (const tone of ["dark", "pale"]) {
  const steps = readdirSync(dir)
    .filter((f) => f.startsWith(`${name}-${tone}-key-`))
    .sort();
  if (!steps.length) continue;
  for (const size of sizes.split(",").map(Number)) {
    const pictures = [];
    for (const key of steps) {
      const lamps = [key, key.replace("-key-", "-fill-")].map((f) =>
        sharp(`${dir}/${f}`)
          .resize(size, size, { kernel: "lanczos3" })
          .toColourspace("srgb")
          .removeAlpha()
          .png()
          .toBuffer(),
      );
      const [top, bottom] = await Promise.all(lamps);
      pictures.push(
        await sharp({ create: { width: size, height: size * 2, channels: 3, background: "#000" } })
          .composite([
            { input: top, left: 0, top: 0 },
            { input: bottom, left: 0, top: size },
          ])
          .webp({ quality: +quality, effort: 6 })
          .toBuffer(),
      );
    }
    const head = Buffer.alloc(4 * (pictures.length + 1));
    head.writeUInt32LE(pictures.length, 0);
    pictures.forEach((p, i) => head.writeUInt32LE(p.length, 4 * (i + 1)));
    const file = `${out}/${name}-${tone}-move-${size}.bin`;
    writeFileSync(file, Buffer.concat([head, ...pictures]));
    console.log(file, pictures.length, "steps", Math.round(pictures.reduce((n, p) => n + p.length, 0) / 1024), "KB");
  }
}
