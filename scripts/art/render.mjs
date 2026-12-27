// node scripts/art/render.mjs <names,comma|all> <size> <frames> <samples> [tones] [rawdir]: traces each lamp on the GPU
import { writeFileSync, mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { SCENES } from "./scenes.mjs";
const [names, size, frames, spp, tones = "0,1", out = "raw"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-gpu-watchdog"],
});
const p = await b.newPage();
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(new URL("./tracer.html", import.meta.url).href);
await p.waitForFunction(() => window.render);
console.log(await p.evaluate(() => window.gpu()));
for (const n of names === "all" ? Object.keys(SCENES) : names.split(","))
  for (const tone of tones.split(",").map(Number))
    for (const light of [0, 1]) {
      const t = Date.now();
      const s = await p.evaluate((a) => window.render(a), {
        ...SCENES[n],
        size: +size,
        frames: +frames,
        spp: +spp,
        tone,
        light,
      });
      writeFileSync(`${out}/${n}-${tone}-${light}.f32`, Buffer.from(s, "base64"));
      console.log(n, tone, light, Date.now() - t, "ms");
    }
await b.close();
