import { blank, crop, load, resize, save, type Rgba } from "./img.ts";

export const GRID = 30;
export const CELL = Math.ceil(466 / GRID);
const BANDS = 5;

export interface Occluder {
  file: string;
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  threshold: number;
}

export interface DepthOut {
  occluders: Occluder[];
  grid: number[];
}

function inPoly(poly: [number, number][], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Cuts the background into layers that can stand in front of Nell. A pixel joins the layer for threshold t when it is
// nearer than t and some walkable floor farther than t lies below it in its column, because only then can Nell stand
// behind it. The grid holds the floor depth under each cell, which Nell's feet look up at run time.
export async function depthLayers(sceneId: string, bgPath: string, depthPath: string, walk: [number, number][], outDir: string, size: number): Promise<DepthOut> {
  const bg = await resize(await load(bgPath), size, size);
  const dimg = await resize(await load(depthPath), size, size);
  const depth = new Uint8Array(size * size);
  for (let i = 0; i < depth.length; i++) depth[i] = Math.round((dimg.d[i * 4]! + dimg.d[i * 4 + 1]! + dimg.d[i * 4 + 2]!) / 3);
  // Some of the generated maps keep the painting's dark ink lines; a 5x5 closing (max then min) removes lines thinner than
  // the window without moving object edges.
  close(depth, size, 2);

  const floor = new Uint8Array(size * size);
  const floorDepths: number[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inPoly(walk, x, y)) {
        floor[y * size + x] = 1;
        floorDepths.push(depth[y * size + x]!);
      }
    }
  }
  floorDepths.sort((a, b) => a - b);
  const q = (f: number) => floorDepths[Math.min(floorDepths.length - 1, Math.floor(f * floorDepths.length))] ?? 128;

  // Farthest walkable floor at or below each pixel in its column.
  const minBelow = new Uint16Array(size * size).fill(999);
  for (let x = 0; x < size; x++) {
    let m = 999;
    for (let y = size - 1; y >= 0; y--) {
      if (floor[y * size + x]) m = Math.min(m, depth[y * size + x]!);
      minBelow[y * size + x] = m;
    }
  }

  const occluders: Occluder[] = [];
  for (let b = 1; b <= BANDS; b++) {
    const t = q(b / (BANDS + 1));
    const layer: Rgba = blank(size, size);
    let x0 = size;
    let y0 = size;
    let x1 = -1;
    let y1 = -1;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        if (floor[i] || depth[i]! < t + 6 || minBelow[i]! >= t) continue;
        layer.d[i * 4] = bg.d[i * 4]!;
        layer.d[i * 4 + 1] = bg.d[i * 4 + 1]!;
        layer.d[i * 4 + 2] = bg.d[i * 4 + 2]!;
        layer.d[i * 4 + 3] = 255;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
    if (x1 < 0 || (x1 - x0 + 1) * (y1 - y0 + 1) < 64) continue;
    const id = `occ_${sceneId}_${b}`;
    const c = crop(layer, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    await save(c, `${outDir}/${id}.png`, true);
    occluders.push({ id, file: `${id}.png`, x: x0, y: y0, w: c.w, h: c.h, threshold: t });
  }

  const grid: number[] = [];
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      let sum = 0;
      let n = 0;
      for (let y = gy * CELL; y < Math.min(size, (gy + 1) * CELL); y++) {
        for (let x = gx * CELL; x < Math.min(size, (gx + 1) * CELL); x++) {
          sum += depth[y * size + x]!;
          n++;
        }
      }
      grid.push(n ? Math.round(sum / n) : 0);
    }
  }
  return { occluders, grid };
}

function filter(src: Uint8Array, size: number, r: number, pick: (a: number, b: number) => number): Uint8Array {
  const tmp = new Uint8Array(src.length);
  const out = new Uint8Array(src.length);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = src[y * size + x]!;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        if (xx >= 0 && xx < size) v = pick(v, src[y * size + xx]!);
      }
      tmp[y * size + x] = v;
    }
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let v = tmp[y * size + x]!;
      for (let k = -r; k <= r; k++) {
        const yy = y + k;
        if (yy >= 0 && yy < size) v = pick(v, tmp[yy * size + x]!);
      }
      out[y * size + x] = v;
    }
  }
  return out;
}

function close(depth: Uint8Array, size: number, r: number): void {
  const closed = filter(filter(depth, size, r, Math.max), size, r, Math.min);
  depth.set(closed);
}
