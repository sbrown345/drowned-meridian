import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { blank, circleMask, columnRuns, crop, flipX, keyMagenta, load, radial, resize, save, svg, trim, type Rgba } from "./img.ts";

const ROOT = join(import.meta.dir, "..");
const RAW = join(ROOT, "art", "raw");
const OUT = join(ROOT, "gen", "resources", "drawables");

export const SCREEN = 466;
export const NELL_H = 200;

export interface Bitmap {
  id: string;
  file: string;
  w: number;
  h: number;
}

const made: Bitmap[] = [];

async function put(id: string, img: Rgba, alpha: boolean): Promise<Bitmap> {
  const file = `${id}.png`;
  await save(img, join(OUT, file), alpha);
  const b = { id, file, w: img.w, h: img.h };
  made.push(b);
  return b;
}

function raw(name: string): string {
  return join(RAW, `${name}.png`);
}

export function hasRaw(name: string): boolean {
  return existsSync(raw(name));
}

async function fitHeight(img: Rgba, h: number): Promise<Rgba> {
  const w = Math.max(1, Math.round((img.w * h) / img.h));
  return resize(img, w, h);
}

async function fitBox(img: Rgba, box: number): Promise<Rgba> {
  const k = box / Math.max(img.w, img.h);
  return resize(img, Math.max(1, Math.round(img.w * k)), Math.max(1, Math.round(img.h * k)));
}

export async function background(name: string): Promise<Bitmap> {
  if (!hasRaw(name)) {
    console.warn(`[art] ${name}: not painted yet, using a stand-in`);
    const label = name.replace("bg_", "").toUpperCase();
    const s = `<svg xmlns="http://www.w3.org/2000/svg" width="${SCREEN}" height="${SCREEN}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2a3a"/><stop offset="0.62" stop-color="#2c3a48"/><stop offset="0.66" stop-color="#4a3a2a"/><stop offset="1" stop-color="#2a1e14"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="233" y="200" font-size="34" text-anchor="middle" fill="#8aa0b8" font-family="Georgia">${label}</text><text x="233" y="236" font-size="18" text-anchor="middle" fill="#6a7a8a" font-family="Georgia">(painting on its way)</text></svg>`;
    return put(name, await svg(s, SCREEN, SCREEN), false);
  }
  const img = await resize(await load(raw(name)), SCREEN, SCREEN);
  return put(name, img, false);
}

export async function sprite(name: string, height: number, opts: { from?: string; cell?: [number, number, number, number]; flip?: boolean } = {}): Promise<Bitmap> {
  let img = await load(raw(opts.from ?? name));
  if (opts.cell) {
    const [c, r, cols, rows] = opts.cell;
    const cw = Math.floor(img.w / cols);
    const ch = Math.floor(img.h / rows);
    img = crop(img, c * cw, r * ch, cw, ch);
  }
  img = trim(keyMagenta(img));
  if (opts.flip) img = flipX(img);
  return put(name, await fitHeight(img, height), true);
}

// Nell's walk sheet: frames padded to one width, feet on one baseline, plus mirrored copies.
export async function nellFrames(name: string, prefix: string): Promise<{ right: Bitmap[]; left: Bitmap[] }> {
  const sheet = keyMagenta(await load(raw(name)));
  const runs = columnRuns(sheet, 4);
  const frames = runs.map(([a, b]) => trim(crop(sheet, a, 0, b - a, sheet.h)));
  const tallest = Math.max(...frames.map((f) => f.h));
  const widest = Math.max(...frames.map((f) => f.w));
  const right: Bitmap[] = [];
  const left: Bitmap[] = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]!;
    const pad = blank(widest, tallest);
    const ox = Math.floor((widest - f.w) / 2);
    const oy = tallest - f.h;
    for (let y = 0; y < f.h; y++) {
      pad.d.set(f.d.subarray(y * f.w * 4, (y + 1) * f.w * 4), ((y + oy) * widest + ox) * 4);
    }
    const sized = await fitHeight(pad, NELL_H);
    right.push(await put(`${prefix}_r${i}`, sized, true));
    left.push(await put(`${prefix}_l${i}`, flipX(sized), true));
  }
  return { right, left };
}

export async function gridCell(sheet: string, id: string, col: number, row: number, cols: number, rows: number, box: number, round = false): Promise<Bitmap> {
  let img = await load(raw(sheet));
  const cw = Math.floor(img.w / cols);
  const ch = Math.floor(img.h / rows);
  img = trim(keyMagenta(crop(img, col * cw, row * ch, cw, ch)));
  if (round) {
    const side = Math.min(img.w, img.h);
    img = crop(img, Math.floor((img.w - side) / 2), 0, side, side);
    img = circleMask(await resize(img, box, box));
    return put(id, img, true);
  }
  return put(id, await fitBox(img, box), true);
}

// A head crop of a full sprite, for a portrait until the painted ones exist.
export async function portraitFrom(name: string, id: string, fx: number, fy: number, fs: number, box: number): Promise<Bitmap> {
  const img = keyMagenta(await load(raw(name)));
  const s = Math.round(fs * img.w);
  const c = crop(img, Math.round(fx * img.w - s / 2), Math.round(fy * img.h - s / 2), s, s);
  const bgc: Rgba = blank(s, s);
  for (let i = 0; i < bgc.d.length; i += 4) {
    const a = c.d[i + 3]! / 255;
    bgc.d[i] = c.d[i]! * a + 40 * (1 - a);
    bgc.d[i + 1] = c.d[i + 1]! * a + 34 * (1 - a);
    bgc.d[i + 2] = c.d[i + 2]! * a + 30 * (1 - a);
    bgc.d[i + 3] = 255;
  }
  return put(id, circleMask(await resize(bgc, box, box)), true);
}

export async function glowSet(id: string, size: number, rgb: [number, number, number], peaks: [number, number, number], falloff = 2): Promise<Bitmap[]> {
  const out: Bitmap[] = [];
  for (let k = 0; k < 3; k++) out.push(await put(`${id}${k}`, radial(size, rgb, peaks[k]!, falloff), false));
  return out;
}

export async function flat(id: string, w: number, h: number, rgba: [number, number, number, number]): Promise<Bitmap> {
  const img = blank(w, h);
  for (let i = 0; i < img.d.length; i += 4) img.d.set(rgba, i);
  return put(id, img, true);
}

export async function glint(): Promise<Bitmap> {
  const w = 14;
  const h = 3;
  const img = blank(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (1 - Math.abs(x - w / 2) / (w / 2)) * (y === 1 ? 1 : 0.35);
      const i = (y * w + x) * 4;
      img.d[i] = 200 * k;
      img.d[i + 1] = 220 * k;
      img.d[i + 2] = 255 * k;
      img.d[i + 3] = 255;
    }
  }
  return put("glint", img, false);
}

const ICON_STYLE = `fill="none" stroke="#F3DCA4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;

const UI_ICONS: Record<string, string> = {
  ui_eye: `<path d="M8 32 Q32 8 56 32 Q32 56 8 32 Z" ${ICON_STYLE}/><circle cx="32" cy="32" r="8" fill="#F3DCA4"/>`,
  ui_hand: `<path d="M22 56 L18 34 Q16 28 21 28 Q25 28 26 34 L26 14 Q26 9 30 9 Q34 9 34 14 L34 30 L34 11 Q34 7 38 7 Q42 7 42 11 L42 31 L42 15 Q42 11 46 11 Q50 11 50 15 L50 40 Q50 52 42 56 Z" ${ICON_STYLE}/>`,
  ui_mouth: `<path d="M10 14 H54 Q58 14 58 18 V40 Q58 44 54 44 H28 L16 54 V44 H10 Q6 44 6 40 V18 Q6 14 10 14 Z" ${ICON_STYLE}/><circle cx="20" cy="29" r="3" fill="#F3DCA4"/><circle cx="32" cy="29" r="3" fill="#F3DCA4"/><circle cx="44" cy="29" r="3" fill="#F3DCA4"/>`,
  ui_door: `<path d="M16 58 V8 H48 V58" ${ICON_STYLE}/><path d="M16 58 L36 52 V14 L16 8" ${ICON_STYLE}/><circle cx="31" cy="34" r="3" fill="#F3DCA4"/>`,
  ui_satchel: `<path d="M10 24 H54 V52 Q54 56 50 56 H14 Q10 56 10 52 Z" ${ICON_STYLE}/><path d="M22 24 Q22 10 32 10 Q42 10 42 24" ${ICON_STYLE}/><path d="M10 30 H54 M32 30 V40" ${ICON_STYLE}/>`,
};

export async function uiIcons(): Promise<Record<string, Bitmap>> {
  const out: Record<string, Bitmap> = {};
  for (const [id, body] of Object.entries(UI_ICONS)) {
    const img = await svg(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${body}</svg>`, 40, 40);
    out[id] = await put(id, img, true);
  }
  return out;
}

// Stand-in item icon until the painted sheet arrives: a symbol on a disc.
export async function placeholderIcon(id: string, glyph: string, hue: string): Promise<Bitmap> {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="26" fill="${hue}" stroke="#F3DCA4" stroke-width="3"/><text x="32" y="42" font-size="28" text-anchor="middle" fill="#FFF4D8" font-family="Georgia">${glyph}</text></svg>`;
  return put(id, await svg(s, 52, 52), true);
}

export function bitmaps(): Bitmap[] {
  return made;
}

export function startArt(): void {
  mkdirSync(OUT, { recursive: true });
  made.length = 0;
}
