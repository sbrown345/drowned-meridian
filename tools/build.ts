import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CLIPPINGS, DIALOGS, FAIL_COMBINE, FAIL_USE, FAIL_USE_ITEM, ITEMS, MORSE_ABORT, SCENES, SPEAKERS, START_CLIPS, START_ITEMS, START_SCENE, TITLE_FX } from "../game/index.ts";
import type { Choice, Cond, Fx, Script, Step } from "../game/dsl.ts";
import * as art from "./art.ts";
import { buildAudio, LISTEN_MS, morseClip } from "./audio.ts";
import { depthLayers, GRID, CELL } from "./depth.ts";
import { load, crop as cropImg, save } from "./img.ts";

const ROOT = join(import.meta.dir, "..");
const GEN = join(ROOT, "gen");

const OP = { RET: 0, SAY: 1, SET: 2, CLR: 3, GIVE: 4, TAKE: 5, GO: 6, IFNOT: 7, JMP: 8, CHOICES: 9, MORSE: 10, SFX: 11, CLIP: 12, WAIT: 13, WALK: 14, FACE: 15, CARD: 16, SHAKE: 18, LISTEN: 19, END: 20, HOLD: 21, SCRAP: 22 } as const;
const FX = { glow: 1, shimmer: 2, motes: 3, tape: 4, gull: 5, candle: 6, pulse: 7, stars: 8 } as const;
const KIND = { use: 0, talk: 1, take: 2, exit: 3 } as const;

class Table<T extends string | number> {
  readonly items: T[] = [];
  private map = new Map<T, number>();
  id(v: T): number {
    let i = this.map.get(v);
    if (i === undefined) {
      i = this.items.length;
      this.items.push(v);
      this.map.set(v, i);
    }
    return i;
  }
  has(v: T): boolean {
    return this.map.has(v);
  }
}

const S = new Table<string>();
const flags = new Table<string>();
const flagsSet = new Set<string>();
const flagsRead = new Set<string>();
const morseMsgs = new Table<string>();
const sounds = new Table<string>();
const listenMsgs = new Set<string>();
const P: number[] = [];
const C: number[] = [];
const L: number[] = [];
const fixNodes: { at: number; node: string; where: string }[] = [];
const nodeAddr = new Map<string, number>();
let onceCount = 0;

const itemIds = new Map(ITEMS.map((it, i) => [it.id, i]));
const sceneIds = new Map(SCENES.map((s, i) => [s.id, i]));
const speakerIds = new Map(SPEAKERS.map((s, i) => [s.id as string, i]));
const clipIds = new Map(CLIPPINGS.map((c, i) => [c.id, i]));

function item(id: string, where: string): number {
  const i = itemIds.get(id);
  if (i === undefined) throw new Error(`${where}: unknown item ${id}`);
  return i;
}

function cond(c: Cond | undefined, where: string): number {
  if (c === undefined) return -1;
  const list = Array.isArray(c) ? c : [c];
  const at = C.length;
  C.push(list.length);
  for (const t of list) {
    if (t.startsWith("+")) C.push(3, item(t.slice(1), where));
    else if (t.startsWith("-")) C.push(4, item(t.slice(1), where));
    else if (t.startsWith("!")) {
      flagsRead.add(t.slice(1));
      C.push(2, flags.id(t.slice(1)));
    } else {
      flagsRead.add(t);
      C.push(1, flags.id(t));
    }
  }
  return at;
}

function sound(id: string): number {
  return sounds.id(id.startsWith("sfx_") ? id : `sfx_${id}`);
}

function emitStep(s: Step, where: string): void {
  switch (s[0]) {
    case "say": {
      const who = s[1] === "narr" ? -1 : speakerIds.get(s[1]);
      if (who === undefined) throw new Error(`${where}: speaker ${s[1]}`);
      P.push(OP.SAY, who, S.id(s[2]));
      return;
    }
    case "set":
      flagsSet.add(s[1]);
      P.push(OP.SET, flags.id(s[1]));
      return;
    case "clr":
      P.push(OP.CLR, flags.id(s[1]));
      return;
    case "give":
      P.push(OP.GIVE, item(s[1], where));
      return;
    case "take":
      P.push(OP.TAKE, item(s[1], where));
      return;
    case "hold":
      P.push(OP.HOLD, item(s[1], where));
      return;
    case "go": {
      const sc = sceneIds.get(s[1]);
      if (sc === undefined) throw new Error(`${where}: scene ${s[1]}`);
      const entries = Object.keys(SCENES[sc]!.entries);
      const e = entries.indexOf(s[2]);
      if (e < 0) throw new Error(`${where}: scene ${s[1]} has no entry ${s[2]}`);
      P.push(OP.GO, sc, e);
      return;
    }
    case "if": {
      P.push(OP.IFNOT, cond(s[1], where), -1);
      const patchElse = P.length - 1;
      emitSteps(s[2], where);
      if (s[3].length > 0) {
        P.push(OP.JMP, -1);
        const patchEnd = P.length - 1;
        P[patchElse] = P.length;
        emitSteps(s[3], where);
        P[patchEnd] = P.length;
      } else {
        P[patchElse] = P.length;
      }
      return;
    }
    case "node":
      P.push(OP.JMP, -1);
      fixNodes.push({ at: P.length - 1, node: s[1], where });
      return;
    case "choices":
      emitChoices(s[1], where);
      return;
    case "morse":
      P.push(OP.MORSE, morseMsgs.id(s[1]));
      return;
    case "listen":
      P.push(OP.LISTEN, morseMsgs.id(s[1]));
      listenMsgs.add(s[1]);
      return;
    case "sfx":
      P.push(OP.SFX, sound(s[1]));
      return;
    case "clip": {
      const c = clipIds.get(s[1]);
      if (c === undefined) throw new Error(`${where}: clipping ${s[1]}`);
      P.push(OP.CLIP, c);
      return;
    }
    case "wait":
      P.push(OP.WAIT, s[1]);
      return;
    case "walk":
      P.push(OP.WALK, s[1], s[2]);
      return;
    case "face":
      P.push(OP.FACE, s[1] === "l" ? 0 : 1);
      return;
    case "card":
      P.push(OP.CARD, S.id(s[1]));
      return;
    case "shake":
      P.push(OP.SHAKE, s[1]);
      return;
    case "end":
      P.push(OP.END);
      return;
    case "scrap":
      P.push(OP.SCRAP);
      return;
  }
}

function emitSteps(steps: Script, where: string): void {
  for (const s of steps) emitStep(s, where);
}

function emitChoices(cs: Choice[], where: string): void {
  P.push(OP.CHOICES, cs.length);
  const header = P.length;
  for (let i = 0; i < cs.length; i++) P.push(-1, -1, -1);
  cs.forEach((c, i) => {
    let when = c.when === undefined ? [] : Array.isArray(c.when) ? [...c.when] : [c.when];
    let then = c.then;
    if (c.once) {
      const f = `__once${onceCount++}`;
      when = [...when, `!${f}`];
      then = [["set", f], ...then];
    }
    P[header + i * 3] = cond(when.length ? when : undefined, where);
    P[header + i * 3 + 1] = S.id(c.text);
    P[header + i * 3 + 2] = P.length;
    emitSteps(then, `${where} / ${c.text}`);
    if (c.next) emitStep(["node", c.next], where);
    else P.push(OP.RET);
  });
}

function script(steps: Script | undefined, where: string): number {
  if (!steps) return -1;
  const at = P.length;
  emitSteps(steps, where);
  P.push(OP.RET);
  return at;
}

function itemList(rules: Record<string, Script> | undefined, where: string): number {
  if (!rules) return -1;
  const entries = Object.entries(rules).filter(([, s]) => s.length > 0);
  if (!entries.length) return -1;
  const addrs = entries.map(([id, s]) => [item(id, where), script(s, `${where} with ${id}`)] as const);
  const at = L.length;
  L.push(addrs.length);
  for (const [i, a] of addrs) L.push(i, a);
  return at;
}

// ---------------------------------------------------------------------------

rmSync(GEN, { recursive: true, force: true });
mkdirSync(join(GEN, "source"), { recursive: true });
mkdirSync(join(GEN, "resources", "audio"), { recursive: true });
art.startArt();

const imgIndex = new Map<string, number>();
const imgOrder: string[] = [];
function imgRef(id: string): number {
  let i = imgIndex.get(id);
  if (i === undefined) {
    i = imgOrder.length;
    imgOrder.push(id);
    imgIndex.set(id, i);
  }
  return i;
}

const bakeJobs: (() => Promise<unknown>)[] = [];
const baked = new Set<string>();
function bake(id: string, job: () => Promise<unknown>): void {
  if (baked.has(id)) return;
  baked.add(id);
  bakeJobs.push(job);
}

const SPRITE_H: Record<string, number> = { kessler_sleep: 176, gil: 120, anselmo: 214, teo: 172, teo_nobrush: 172, hessel: 214, hessel_aim: 214, hand_plinth: 30 };
const ICON_CELLS: Record<string, [number, number]> = {
  i_scrapbook: [0, 0], i_tape: [1, 0], i_decoded: [2, 0], i_telegram: [3, 0],
  i_paint: [0, 1], i_coin: [1, 1], i_key: [2, 1], i_fob: [3, 1],
  i_hand: [0, 2], i_charcoal: [1, 2], i_rubbing: [2, 2], i_line: [3, 2],
  i_cards: [0, 3], i_chart: [1, 3], i_helmet: [2, 3], i_heart: [3, 3],
};
const ICON_GLYPH: Record<string, [string, string]> = {
  i_scrapbook: ["S", "#6b3a1e"], i_tape: ["~", "#55627a"], i_decoded: ["T", "#4b5a7a"], i_telegram: ["✉", "#7a6a3a"],
  i_paint: ["P", "#1f4fa8"], i_coin: ["◎", "#3e7a5a"], i_hand: ["☝", "#6a6a6a"], i_key: ["K", "#8a6a20"], i_fob: ["⌁", "#8a6a20"],
  i_chart: ["⌖", "#5a4a2a"], i_charcoal: ["/", "#222"], i_rubbing: ["✶", "#7a7060"], i_line: ["∞", "#4a3a2a"],
};
const PORTRAIT_CELLS: Record<string, [number, number]> = {
  p_nell: [0, 0], p_teo: [1, 0], p_gil: [2, 0], p_kessler: [3, 0], p_anselmo: [0, 1], p_hessel: [1, 1], p_marconi: [2, 1], p_warden: [3, 1],
};
const PORTRAIT_FALLBACK: Record<string, [string, number, number, number]> = {
  p_gil: ["gil", 0.5, 0.33, 0.46],
  p_anselmo: ["anselmo", 0.5, 0.13, 0.24],
  p_kessler: ["kessler_sleep", 0.47, 0.22, 0.26],
};
const PORTRAIT_BOX = 60;

// Returns -1 when an optional image has no source yet.
function image(id: string, opts: { sceneBg?: string; patch?: [number, number, number, number]; size?: [number, number]; lit?: [number, number]; height?: number } = {}): number {
  if (opts.height) return scaledVariant(id, opts.height);
  if (id.startsWith("glow_")) {
    const base = imgRef(`${id}0`);
    imgRef(`${id}1`);
    imgRef(`${id}2`);
    const spec: Record<string, [number, [number, number, number], [number, number, number], number]> = {
      glow_amber: [72, [255, 170, 70], [0.35, 0.5, 0.62], 2.2],
      glow_amber_big: [180, [255, 160, 70], [0.16, 0.22, 0.27], 2.0],
      glow_green: [90, [120, 255, 140], [0.28, 0.36, 0.42], 2.2],
      glow_candle: [44, [255, 190, 90], [0.4, 0.55, 0.7], 2.0],
      glow_cool: [150, [110, 160, 255], [0.18, 0.24, 0.3], 2.0],
      glow_sun: [200, [255, 150, 60], [0.3, 0.36, 0.42], 1.8],
      glow_heart: [120, [255, 90, 40], [0.3, 0.45, 0.6], 2.0],
    };
    const g = spec[id];
    if (!g) throw new Error(`glow ${id}`);
    bake(id, () => art.glowSet(id, g[0], g[1], g[2], g[3]));
    return base;
  }
  if (opts.patch && opts.sceneBg) {
    const [x, y, w, h] = opts.patch;
    const bgName = opts.sceneBg;
    bake(id, async () => {
      const { resize } = await import("./img.ts");
      const bg = await resize(await load(join(ROOT, "art", "raw", `${bgName}.png`)), art.SCREEN, art.SCREEN);
      const patch = cropImg(bg, x, y, w, h);
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) {
          const edge = Math.min(xx, yy, w - 1 - xx, h - 1 - yy);
          patch.d[(yy * w + xx) * 4 + 3] = Math.round(255 * Math.min(1, (edge + 1) / 6));
        }
      }
      await save(patch, join(GEN, "resources", "drawables", `${id}.png`), true);
      art.bitmaps().push({ id, file: `${id}.png`, w, h });
    });
    return imgRef(id);
  }
  if (opts.size) {
    if (!art.hasRaw(id)) return -1;
    const [w, h] = opts.size;
    bake(id, async () => {
      const { resize } = await import("./img.ts");
      const img = await resize(await load(join(ROOT, "art", "raw", `${id}.png`)), w, h);
      if (opts.lit && opts.sceneBg) {
        // Lit by the wall it's painted on: each pixel multiplied by the background behind it, so whitewash takes the scene's light.
        const bg = await resize(await load(join(ROOT, "art", "raw", `${opts.sceneBg}.png`)), art.SCREEN, art.SCREEN);
        const [lx, ly] = opts.lit;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const j = ((ly + y) * art.SCREEN + lx + x) * 4;
            for (let c = 0; c < 3; c++) img.d[i + c] = (img.d[i + c]! * Math.min(255, bg.d[j + c]! * 1.08)) / 255;
          }
        }
      }
      await save(img, join(GEN, "resources", "drawables", `${id}.png`), false);
      art.bitmaps().push({ id, file: `${id}.png`, w, h });
    });
    return imgRef(id);
  }
  if (id.startsWith("i_")) {
    const cell = ICON_CELLS[id];
    if (cell && art.hasRaw("sheet_icons")) bake(id, () => art.gridCell("sheet_icons", id, cell[0], cell[1], 4, 4, 54));
    else {
      const g = ICON_GLYPH[id] ?? ["?", "#444"];
      bake(id, () => art.placeholderIcon(id, g[0], g[1]));
    }
    return imgRef(id);
  }
  if (id.startsWith("p_")) {
    const cell = PORTRAIT_CELLS[id];
    if (cell && art.hasRaw("sheet_portraits")) {
      bake(id, () => art.gridCell("sheet_portraits", id, cell[0], cell[1], 4, 2, PORTRAIT_BOX, true));
      return imgRef(id);
    }
    const fb = PORTRAIT_FALLBACK[id];
    if (fb && art.hasRaw(fb[0])) {
      bake(id, () => art.portraitFrom(fb[0], id, fb[1], fb[2], fb[3], PORTRAIT_BOX));
      return imgRef(id);
    }
    return -1;
  }
  if (id.startsWith("marconi_")) {
    if (!art.hasRaw("marconi_sheet")) return -1;
    const k = Number(id.slice(-1));
    bake(id, () => art.sprite(id, 66, { from: "marconi_sheet", cell: [k, 0, 2, 1] }));
    return imgRef(id);
  }
  if (id.startsWith("ui_")) {
    bake("ui", () => art.uiIcons());
    return imgRef(id);
  }
  if (id === "panel") {
    bake(id, () => art.flat("panel", 8, 8, [12, 9, 7, 205]));
    return imgRef(id);
  }
  if (id === "dim") {
    bake(id, () => art.flat("dim", 8, 8, [0, 0, 0, 160]));
    return imgRef(id);
  }
  if (id === "glint") {
    bake(id, () => art.glint());
    return imgRef(id);
  }
  if (id.startsWith("bg_")) {
    bake(id, () => art.background(id));
    return imgRef(id);
  }
  if (!art.hasRaw(id)) return -1;
  const h = SPRITE_H[id];
  if (!h) throw new Error(`no height for sprite ${id}`);
  bake(id, () => art.sprite(id, h));
  return imgRef(id);
}

// The same sprite or icon baked at another height, for scenes that need it bigger or smaller.
function scaledVariant(id: string, height: number): number {
  const vid = `${id}_h${height}`;
  if (id.startsWith("i_")) {
    const cell = ICON_CELLS[id];
    if (!cell || !art.hasRaw("sheet_icons")) return image(id);
    bake(vid, () => art.gridCell("sheet_icons", vid, cell[0], cell[1], 4, 4, height));
    return imgRef(vid);
  }
  if (!art.hasRaw(id)) return -1;
  bake(vid, () => art.sprite(vid, height, { from: id }));
  return imgRef(vid);
}

// ---------------------------------------------------------------------------

const sizeOf = new Map<string, [number, number]>();

const fxRecords = (list: Fx[] | undefined): number[] => {
  const out: number[] = [];
  for (const f of list ?? []) {
    const t = FX[f[0]];
    const rest = f.slice(1).map((v) => (typeof v === "string" ? image(v) : v));
    if (f[0] === "candle") rest.push(image("glow_candle"));
    while (rest.length < 5) rest.push(0);
    out.push(t, ...(rest as number[]));
  }
  return out;
};

const rez = (id: string) => `Rez.Drawables.${id}`;

interface SceneOut {
  bg: string;
  bgAlt: (number | string)[];
  walk: number[];
  nell: number[];
  entries: number[];
  enter: number;
  hs: number[];
  spr: (number | { img: string; x: number; y: number; anchor: "foot" | "top" })[];
  fx: number[];
  occ: number[];
  grid: number[];
}

// View.mc MENU_BTN_Y
const MENU_BTN_Y = 30;
const sceneOut: SceneOut[] = [];
for (const sc of SCENES) {
  const where = sc.id;
  image(sc.bg);
  const hs: number[] = [];
  for (const h of sc.hotspots) {
    const w = `${where}.${h.id}`;
    const [x, y, ww, hh] = h.rect;
    const walk = h.walk ?? [Math.round(x + ww / 2), y + hh + 12];
    const cx = x + ww / 2 - 233;
    const cy = y + hh / 2 - 233;
    if (Math.hypot(cx, cy) > 222) console.warn(`[layout] ${w}: centre is outside the round screen`);
    if (Math.hypot(cx, cy + 233 - MENU_BTN_Y) < 40) console.warn(`[layout] ${w}: centre is under the menu button, which wins the tap`);
    hs.push(x, y, ww, hh, S.id(h.name), walk[0], walk[1], h.face === undefined ? -1 : h.face === "l" ? 0 : 1, cond(h.when, w), script(h.look, `${w} look`), script(h.use, `${w} use`), itemList(h.with, w), KIND[h.kind ?? "use"]);
  }
  const spr: SceneOut["spr"] = [];
  for (const s of sc.sprites ?? []) {
    const a = image(s.img, { sceneBg: sc.bg, patch: s.patch, size: s.size, lit: s.lit ? [s.x, s.y] : undefined, height: s.height });
    if (a < 0) {
      console.warn(`[art] ${where}: no image for ${s.img} yet, sprite skipped`);
      continue;
    }
    const b = s.alt ? image(s.alt) : -1;
    spr.push(a, b, { img: s.patch || s.size ? "" : s.height ? `${s.img}_h${s.height}` : s.img, x: s.x, y: s.y, anchor: s.patch || s.size ? "top" : "foot" }, cond(s.when, where), s.front ? 1 : 0, s.animMs ?? 0);
  }
  const n = sc.nell;
  const bgAlt = (sc.bgAlt ?? []).flatMap((a) => {
    if (!art.hasRaw(a.img)) {
      console.warn(`[art] ${where}: no ${a.img} yet, background swap skipped`);
      return [];
    }
    image(a.img);
    return [cond(a.when, `${where} bgAlt`), rez(a.img)];
  });
  sceneOut.push({
    bg: sc.bg,
    bgAlt,
    walk: sc.walk.flat(),
    nell: n ? [n.yFar, n.hFar, n.yNear, n.hNear, sc.suit && art.hasRaw("nell_dive_sheet") ? 1 : 0] : [0, 0, 0, 0, 0],
    entries: Object.values(sc.entries).flatMap(([x, y, f]) => [x, y, f === "l" ? 0 : 1]),
    enter: script(sc.enter, `${where} enter`),
    hs,
    spr,
    fx: fxRecords(sc.fx),
    occ: [],
    grid: [],
  });
}

for (const d of DIALOGS) {
  for (const [name, steps] of Object.entries(d.nodes)) {
    if (nodeAddr.has(name)) throw new Error(`node ${name} defined twice`);
    nodeAddr.set(name, script(steps, `${d.id}.${name}`));
  }
}

const itemOut = ITEMS.map((it) => ({ name: S.id(it.name), icon: image(it.icon), look: script(it.look, `item ${it.id}`), comb: itemList(it.with, `item ${it.id}`) }));

const startClips = START_CLIPS.reduce((m, c) => m | (1 << clipIds.get(c)!), 0);
const failUse = script(FAIL_USE, "fail use");
const failUseItem = script(FAIL_USE_ITEM, "fail use item");
const failCombine = script(FAIL_COMBINE, "fail combine");
const morseAbort = script(MORSE_ABORT, "morse abort");

for (const f of fixNodes) {
  const a = nodeAddr.get(f.node);
  if (a === undefined) throw new Error(`${f.where}: unknown node ${f.node}`);
  P[f.at] = a;
}
for (const f of flagsRead) if (!flagsSet.has(f) && !f.startsWith("__once")) console.warn(`[script] flag ${f} is tested but never set`);

const ui = { panel: image("panel"), dim: image("dim"), glint: image("glint"), eye: image("ui_eye"), hand: image("ui_hand"), mouth: image("ui_mouth"), door: image("ui_door"), satchel: image("ui_satchel"), title: image("bg_title") };
const titleFx = fxRecords(TITLE_FX);
const portraits = SPEAKERS.map((s) => (s.portrait ? image(s.portrait) : -1));
for (const s of ["sfx_click", "sfx_pickup", "sfx_paper", "sfx_success", "sfx_dot", "sfx_dash", "sfx_parrot", "sfx_door", "sfx_stone"]) sounds.id(s);

const nell = await art.nellFrames("nell_sheet", "nell");
const dive = art.hasRaw("nell_dive_sheet") ? await art.nellFrames("nell_dive_sheet", "dive") : nell;
for (const job of bakeJobs) await job();

for (let i = 0; i < SCENES.length; i++) {
  const sc = SCENES[i]!;
  const dname = sc.bg.replace("bg_", "depth_");
  if (!art.hasRaw(dname) || !art.hasRaw(sc.bg)) continue;
  const d = await depthLayers(sc.id, join(ROOT, "art", "raw", `${sc.bg}.png`), join(ROOT, "art", "raw", `${dname}.png`), sc.walk, join(GEN, "resources", "drawables"), art.SCREEN);
  for (const o of d.occluders) {
    art.bitmaps().push({ id: o.id, file: o.file, w: o.w, h: o.h });
    sceneOut[i]!.occ.push(imgRef(o.id), o.x, o.y, o.threshold);
  }
  sceneOut[i]!.grid = d.grid;
  console.log(`depth ${sc.id}: ${d.occluders.length} walk-behind layers`);
}
for (const b of art.bitmaps()) sizeOf.set(b.id, [b.w, b.h]);

// ---------------------------------------------------------------------------

const morseCode = [".-", "-...", "-.-.", "-..", ".", "..-.", "--.", "....", "..", ".---", "-.-", ".-..", "--", "-.", "---", ".--.", "--.-", ".-.", "...", "-", "..-", "...-", ".--", "-..-", "-.--", "--.."];
const morseOf = (ch: string) => morseCode["ABCDEFGHIJKLMNOPQRSTUVWXYZ".indexOf(ch)] ?? "";
const morseClips: Record<string, () => Float32Array> = {};
const morseAud = morseMsgs.items.map((m, i) => {
  if (!listenMsgs.has(m)) return -1;
  morseClips[`morse_${i}`] = morseClip(m, morseOf);
  return sounds.id(`morse_${i}`);
});
const audio = buildAudio(join(GEN, "resources", "audio"), sounds.items, morseClips);

const mc = (v: unknown): string => {
  if (Array.isArray(v)) return `[${v.map(mc).join(", ")}]`;
  if (typeof v === "string") return JSON.stringify(v).replace(/\\u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  return String(v);
};
const wrapList = (xs: string[]) => `[\n        ${xs.join(",\n        ")}\n    ]`;

const spriteRecords = sceneOut.map((s) =>
  s.spr.map((v) => {
    if (typeof v === "number") return v;
    if (v.anchor === "top") return `${v.x}, ${v.y}`;
    const [w, h] = sizeOf.get(v.img)!;
    return `${Math.round(v.x - w / 2)}, ${v.y - h}`;
  }),
);


const spkNames = SPEAKERS.map((s) => S.id(s.name));
const clipTitles = CLIPPINGS.map((c) => S.id(c.title));
const clipTexts = CLIPPINGS.map((c) => S.id(c.text));
const clipNotes = CLIPPINGS.map((c) => S.id(c.note));

const lines = [
  "// Generated by tools/build.ts from game/. Do not edit.",
  "import Toybox.Lang;",
  "",
  "module GD {",
  `    const FLAG_COUNT = ${flags.items.length};`,
  `    const START_SCENE = ${sceneIds.get(START_SCENE)};`,
  `    const START_CLIPS = ${startClips};`,
  `    const START_ITEMS = ${mc(START_ITEMS.map((i) => item(i, "start")))};`,
  `    const FAIL_USE = ${failUse};`,
  `    const FAIL_USE_ITEM = ${failUseItem};`,
  `    const FAIL_COMBINE = ${failCombine};`,
  `    const MORSE_ABORT = ${morseAbort};`,
  `    const FLAG_END = ${flags.id("the_end")};`,
  `    const NELL_H = ${art.NELL_H};`,
  `    const P = ${mc(P)};`,
  `    const C = ${mc(C)};`,
  `    const L = ${mc(L)};`,
  `    const S = ${wrapList(S.items.map((s) => mc(s)))};`,
  `    const IMG = ${wrapList(imgOrder.map(rez))};`,
  `    const NELL_R = [${nell.right.map((b) => rez(b.id)).join(", ")}];`,
  `    const NELL_L = [${nell.left.map((b) => rez(b.id)).join(", ")}];`,
  `    const DIVE_R = [${dive.right.map((b) => rez(b.id)).join(", ")}];`,
  `    const DIVE_L = [${dive.left.map((b) => rez(b.id)).join(", ")}];`,
  `    const SC_BG = [${sceneOut.map((s) => rez(s.bg)).join(", ")}];`,
  `    const SC_BGALT = [${sceneOut.map((s) => `[${s.bgAlt.join(", ")}]`).join(", ")}];`,
  `    const SC_WALK = ${mc(sceneOut.map((s) => s.walk))};`,
  `    const SC_NELL = ${mc(sceneOut.map((s) => s.nell))};`,
  `    const SC_ENTRY = ${mc(sceneOut.map((s) => s.entries))};`,
  `    const SC_ENTER = ${mc(sceneOut.map((s) => s.enter))};`,
  `    const SC_HS = ${wrapList(sceneOut.map((s) => mc(s.hs)))};`,
  `    const SC_SPR = ${wrapList(spriteRecords.map((r) => `[${r.join(", ")}]`))};`,
  `    const SC_FX = ${wrapList(sceneOut.map((s) => mc(s.fx)))};`,
  `    const SC_OCC = ${wrapList(sceneOut.map((s) => mc(s.occ)))};`,
  `    const SC_DGRID = ${wrapList(sceneOut.map((s) => (s.grid.length ? `[${s.grid.join(",")}]b` : "null")))};`,
  `    const DGRID = ${GRID};`,
  `    const DCELL = ${CELL};`,
  `    const TITLE_FX = ${mc(titleFx)};`,
  `    const IT_NAME = ${mc(itemOut.map((i) => i.name))};`,
  `    const IT_ICON = ${mc(itemOut.map((i) => i.icon))};`,
  `    const IT_LOOK = ${mc(itemOut.map((i) => i.look))};`,
  `    const IT_COMB = ${mc(itemOut.map((i) => i.comb))};`,
  `    const SPK_NAME = ${mc(spkNames)};`,
  `    const SPK_COLOR = ${mc(SPEAKERS.map((s) => `0x${s.color.toString(16).padStart(6, "0")}`))};`.replace(/"/g, ""),
  `    const SPK_PORTRAIT = ${mc(portraits)};`,
  `    const SPK_MARCONI = ${speakerIds.get("marconi")};`,
  `    const CLIP_TITLE = ${mc(clipTitles)};`,
  `    const CLIP_TEXT = ${mc(clipTexts)};`,
  `    const CLIP_NOTE = ${mc(clipNotes)};`,
  `    const MORSE = ${mc(morseMsgs.items)};`,
  `    const MORSE_CODE = ${mc(morseCode)};`,
  `    const AUD = [${audio.map((a) => `Rez.Audios.${a.id}`).join(", ")}];`,
  `    const AUD_MS = ${mc(audio.map((a) => a.ms))};`,
  `    const MORSE_AUD = ${mc(morseAud)};`,
  ...Object.entries(LISTEN_MS).map(([k, v]) => `    const LISTEN_${k.toUpperCase()} = ${v};`),
  ...["click", "pickup", "paper", "success", "dot", "dash", "parrot", "door"].map((s) => `    const SFX_${s.toUpperCase()} = ${sounds.id(`sfx_${s}`)};`),
  ...Object.entries(ui).map(([k, v]) => `    const IMG_${k.toUpperCase()} = ${v};`),
  "}",
  "",
];
writeFileSync(join(GEN, "source", "GameData.mc"), lines.join("\n"));
writeFileSync(
  join(GEN, "meta.json"),
  JSON.stringify({
    flags: Object.fromEntries(flags.items.map((f, i) => [f, i])),
    strings: Object.fromEntries(S.items.map((t, i) => [t, i])),
    items: Object.fromEntries(ITEMS.map((it, i) => [it.id, i])),
    scenes: Object.fromEntries(SCENES.map((sc, i) => [sc.id, { idx: i, hotspots: Object.fromEntries(sc.hotspots.map((h) => [h.id, [Math.round(h.rect[0] + h.rect[2] / 2), Math.round(h.rect[1] + h.rect[3] / 2), h.kind ?? "use"]])) }])),
  }),
);

const bitmapXml = art
  .bitmaps()
  .map((b) => `    <bitmap id="${b.id}" filename="${b.file}" automaticPalette="false" packingFormat="${b.id.startsWith("bg_") ? "default" : "png"}"/>`)
  .join("\n");
writeFileSync(join(GEN, "resources", "drawables", "drawables.xml"), `<drawables>\n${bitmapXml}\n</drawables>\n`);
writeFileSync(join(GEN, "resources", "audio", "audio.xml"), `<resources>\n    <audios>\n${audio.map((a) => `        <audio id="${a.id}" filename="${a.file}"/>`).join("\n")}\n    </audios>\n</resources>\n`);

const missing = imgOrder.filter((id) => !art.bitmaps().some((b) => b.id === id));
if (missing.length) throw new Error(`images referenced but not baked: ${missing.join(", ")}`);
console.log(`gen: ${SCENES.length} scenes, ${ITEMS.length} items, ${flags.items.length} flags, ${S.items.length} strings, P ${P.length}, ${art.bitmaps().length} bitmaps, ${audio.length} sounds`);
