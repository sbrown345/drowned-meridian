import sharp from "sharp";

export interface Rgba {
  w: number;
  h: number;
  d: Uint8ClampedArray;
}

export async function load(path: string): Promise<Rgba> {
  const { data, info } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) };
}

export function toSharp(img: Rgba) {
  return sharp(Buffer.from(img.d.buffer, img.d.byteOffset, img.d.length), { raw: { width: img.w, height: img.h, channels: 4 } });
}

export async function save(img: Rgba, path: string, alpha: boolean): Promise<void> {
  let s = toSharp(img);
  if (!alpha) s = s.removeAlpha();
  await s.png({ compressionLevel: 9, palette: false }).toFile(path);
}

export async function resize(img: Rgba, w: number, h: number): Promise<Rgba> {
  // Premultiply so transparent magenta-keyed edges don't bleed colour into the result.
  const pre = new Uint8ClampedArray(img.d.length);
  for (let i = 0; i < img.d.length; i += 4) {
    const a = img.d[i + 3]! / 255;
    pre[i] = img.d[i]! * a;
    pre[i + 1] = img.d[i + 1]! * a;
    pre[i + 2] = img.d[i + 2]! * a;
    pre[i + 3] = img.d[i + 3]!;
  }
  const { data } = await sharp(Buffer.from(pre.buffer), { raw: { width: img.w, height: img.h, channels: 4 } })
    .resize(w, h, { kernel: "lanczos3", fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]!;
    const k = a > 0 ? 255 / a : 0;
    out[i] = data[i]! * k;
    out[i + 1] = data[i + 1]! * k;
    out[i + 2] = data[i + 2]! * k;
    out[i + 3] = a;
  }
  return { w, h, d: out };
}

export function crop(img: Rgba, x: number, y: number, w: number, h: number): Rgba {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const sx = x + xx;
      const sy = y + yy;
      if (sx < 0 || sy < 0 || sx >= img.w || sy >= img.h) continue;
      const si = (sy * img.w + sx) * 4;
      const di = (yy * w + xx) * 4;
      d[di] = img.d[si]!;
      d[di + 1] = img.d[si + 1]!;
      d[di + 2] = img.d[si + 2]!;
      d[di + 3] = img.d[si + 3]!;
    }
  }
  return { w, h, d };
}

export function flipX(img: Rgba): Rgba {
  const d = new Uint8ClampedArray(img.d.length);
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const si = (y * img.w + x) * 4;
      const di = (y * img.w + (img.w - 1 - x)) * 4;
      d[di] = img.d[si]!;
      d[di + 1] = img.d[si + 1]!;
      d[di + 2] = img.d[si + 2]!;
      d[di + 3] = img.d[si + 3]!;
    }
  }
  return { w: img.w, h: img.h, d };
}

function magentaScore(r: number, g: number, b: number): number {
  return Math.min(r, b) - g;
}

// The image generator has no alpha, so sprites come on flat #FF00FF: remove it, soften the edge, pull the pink fringe out.
export function keyMagenta(img: Rgba): Rgba {
  const { w, h } = img;
  const d = new Uint8ClampedArray(img.d);
  const n = w * h;
  const score = new Int16Array(n);
  for (let i = 0; i < n; i++) score[i] = magentaScore(d[i * 4]!, d[i * 4 + 1]!, d[i * 4 + 2]!);
  const bg = new Uint8Array(n);
  const q = new Int32Array(n);
  let head = 0;
  let tail = 0;
  const push = (i: number) => {
    if (!bg[i] && score[i]! > 60) {
      bg[i] = 1;
      q[tail++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (head < tail) {
    const i = q[head++]!;
    const x = i % w;
    const y = (i / w) | 0;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h - 1) push(i + w);
  }
  for (let i = 0; i < n; i++) {
    const r = d[i * 4]!;
    const g = d[i * 4 + 1]!;
    const b = d[i * 4 + 2]!;
    if (r > 190 && b > 190 && g < 90) bg[i] = 1;
  }
  for (let i = 0; i < n; i++) {
    if (bg[i]) {
      d[i * 4 + 3] = 0;
      continue;
    }
    const x = i % w;
    const y = (i / w) | 0;
    let edge = false;
    for (let dy = -1; dy <= 1 && !edge; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && bg[yy * w + xx]) {
          edge = true;
          break;
        }
      }
    }
    const s = score[i]!;
    if (s > 0) {
      const r = d[i * 4]!;
      const g = d[i * 4 + 1]!;
      const b = d[i * 4 + 2]!;
      const lim = Math.max(g, Math.min(r, b) - s);
      d[i * 4] = Math.min(r, lim + (r - Math.min(r, b)));
      d[i * 4 + 2] = Math.min(b, lim + (b - Math.min(r, b)));
      if (edge) d[i * 4 + 3] = Math.max(0, 255 - s * 2);
    } else if (edge) {
      d[i * 4 + 3] = 220;
    }
  }
  return { w, h, d };
}

export function bbox(img: Rgba, thr = 16): [number, number, number, number] {
  let x0 = img.w;
  let y0 = img.h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      if (img.d[(y * img.w + x) * 4 + 3]! > thr) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return [0, 0, img.w, img.h];
  return [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}

export function trim(img: Rgba): Rgba {
  const [x, y, w, h] = bbox(img);
  return crop(img, x, y, w, h);
}

// Column runs that contain any opaque pixel: the frames of a horizontal sprite strip.
export function columnRuns(img: Rgba, minGap = 6): [number, number][] {
  const used: boolean[] = [];
  for (let x = 0; x < img.w; x++) {
    let any = false;
    for (let y = 0; y < img.h && !any; y++) any = img.d[(y * img.w + x) * 4 + 3]! > 40;
    used.push(any);
  }
  const runs: [number, number][] = [];
  let start = -1;
  let gap = 0;
  for (let x = 0; x <= img.w; x++) {
    const u = x < img.w && used[x];
    if (u) {
      if (start < 0) start = x;
      gap = 0;
    } else if (start >= 0) {
      gap++;
      if (gap >= minGap || x === img.w) {
        runs.push([start, x - gap + 1]);
        start = -1;
        gap = 0;
      }
    }
  }
  return runs;
}

export function circleMask(img: Rgba): Rgba {
  const d = new Uint8ClampedArray(img.d);
  const r = Math.min(img.w, img.h) / 2;
  const cx = img.w / 2;
  const cy = img.h / 2;
  for (let y = 0; y < img.h; y++) {
    for (let x = 0; x < img.w; x++) {
      const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const a = Math.max(0, Math.min(1, r - dist));
      const i = (y * img.w + x) * 4 + 3;
      d[i] = Math.round(d[i]! * a);
    }
  }
  return { w: img.w, h: img.h, d };
}

export function blank(w: number, h: number): Rgba {
  return { w, h, d: new Uint8ClampedArray(w * h * 4) };
}

export function radial(size: number, rgb: [number, number, number], peak: number, falloff = 2): Rgba {
  const img = blank(size, size);
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = Math.min(1, Math.hypot(x + 0.5 - c, y + 0.5 - c) / c);
      const k = Math.pow(1 - t, falloff) * peak;
      const i = (y * size + x) * 4;
      img.d[i] = rgb[0] * k;
      img.d[i + 1] = rgb[1] * k;
      img.d[i + 2] = rgb[2] * k;
      img.d[i + 3] = 255;
    }
  }
  return img;
}

export async function svg(svgText: string, w: number, h: number): Promise<Rgba> {
  const { data, info } = await sharp(Buffer.from(svgText)).resize(w, h).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) };
}
