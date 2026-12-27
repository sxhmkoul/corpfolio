// node scripts/art/move.mjs <name> <steps> <size> <frames> <samples> <outdir> [tones]
// Renders a sculpture at every step of its movement (MOVES in scenes.mjs) as grey PNGs. Steps already there are kept,
// so an interrupted run goes on where it stopped. Then run pack.mjs.
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { grade } from "./grade.mjs";
import { MOVES, SCENES } from "./scenes.mjs";

const [name, steps, size, frames, spp, out, tones = "0,1"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-watchdog"],
});
const p = await b.newPage();
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(new URL("./tracer.html", import.meta.url).href);
await p.waitForFunction(() => window.render);
for (const tone of tones.split(",").map(Number))
  for (let i = 0; i < +steps; i++) {
    const from = Date.now();
    for (const light of [0, 1]) {
      const file = `${out}/${name}-${tone ? "pale" : "dark"}-${light ? "fill" : "key"}-${String(i).padStart(3, "0")}.png`;
      if (existsSync(file)) continue;
      const raw = await p.evaluate((a) => window.render(a), {
        ...SCENES[name],
        boxes: MOVES[name](i / (steps - 1)),
        size: +size,
        frames: +frames,
        spp: +spp,
        tone,
        light,
      });
      writeFileSync(`${out}/step-${tone}-${light}.f32`, Buffer.from(raw, "base64"));
      const { g } = grade(out, "step", tone, light, tone ? 1 : 1.12);
      rmSync(`${out}/step-${tone}-${light}.f32`);
      const grey = Buffer.from(g.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)));
      await sharp(grey, { raw: { width: +size, height: +size, channels: 1 } })
        .toColourspace("b-w")
        .png()
        .toFile(file);
    }
    console.log(tone ? "pale" : "dark", i, Date.now() - from, "ms");
  }
await b.close();
