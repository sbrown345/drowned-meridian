import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { join } from "node:path";
import { background, startArt } from "./art.ts";

const S = 2;
startArt();
mkdirSync("out", { recursive: true });
for (const name of process.argv.slice(2)) {
  await background(name);
  const lines: string[] = [];
  for (let v = 0; v <= 466; v += 25) {
    const major = v % 50 === 0;
    lines.push(`<line x1="${v * S}" y1="0" x2="${v * S}" y2="${466 * S}" stroke="#0ff" stroke-opacity="${major ? 0.55 : 0.2}"/>`, `<line x1="0" y1="${v * S}" x2="${466 * S}" y2="${v * S}" stroke="#0ff" stroke-opacity="${major ? 0.55 : 0.2}"/>`);
    if (major) lines.push(`<text x="${v * S + 3}" y="22" font-size="20" fill="#ff0" stroke="#000" stroke-width="0.6">${v}</text>`, `<text x="3" y="${v * S + 22}" font-size="20" fill="#ff0" stroke="#000" stroke-width="0.6">${v}</text>`);
  }
  lines.push(`<circle cx="${233 * S}" cy="${233 * S}" r="${233 * S}" fill="none" stroke="#f00" stroke-width="3"/>`);
  const svgOv = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${466 * S}" height="${466 * S}">${lines.join("")}</svg>`);
  const big = await sharp(join("gen/resources/drawables", `${name}.png`)).resize(466 * S, 466 * S).toBuffer();
  await sharp(big).composite([{ input: svgOv }]).toFile(join("out", `grid_${name}.png`));
}
