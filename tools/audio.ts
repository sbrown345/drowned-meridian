import { writeFileSync } from "node:fs";
import { join } from "node:path";

// 16 kHz mono WAV is the format MJ Audio played hundreds of times on the fenix 9 Pro (monkeyjump WATCH-PERF.md).
export const HZ = 16000;

function noteHz(n: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(n);
  if (!m) throw new Error(`bad note ${n}`);
  const base: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  let semi = base[m[1]!]! + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * Math.pow(2, semi / 12);
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Voice = (buf: Float32Array, at: number, hz: number, dur: number, vel: number) => void;

const bell: Voice = (buf, at, hz, dur, vel) => {
  const len = Math.round(2.2 * HZ);
  for (let i = 0; i < len && at + i < buf.length; i++) {
    const t = i / HZ;
    const m = Math.sin(2 * Math.PI * hz * 3.5 * t) * 2 * Math.exp(-t * 4);
    buf[at + i]! += Math.sin(2 * Math.PI * hz * t + m) * Math.exp(-t * 2.2) * vel;
  }
};
function lowpass(x: Float32Array, cutoff: number): Float32Array {
  const a = 1 - Math.exp((-2 * Math.PI * cutoff) / HZ);
  const y = new Float32Array(x.length);
  let s = 0;
  for (let i = 0; i < x.length; i++) {
    s += (x[i]! - s) * a;
    y[i] = s;
  }
  return y;
}

function normalize(x: Float32Array, peak = 0.85): Float32Array {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  const k = m > 0 ? peak / m : 1;
  return x.map((v) => Math.tanh(v * k * 1.1) / Math.tanh(1.1));
}

export function wav(x: Float32Array): Buffer {
  const n = x.length;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * 2, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(HZ, 24);
  b.writeUInt32LE(HZ * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i]!)) * 32767), 44 + i * 2);
  return b;
}

function tone(len: number, f: (t: number) => number): Float32Array {
  const n = Math.round(len * HZ);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = f(i / HZ);
  return x;
}

function noiseShaped(len: number, cutoff: number, envf: (t: number) => number, seed = 1): Float32Array {
  const r = rng(seed);
  const raw = tone(len, () => r() * 2 - 1);
  const lp = lowpass(raw, cutoff);
  return lp.map((v, i) => v * envf(i / HZ) * 2.5);
}

function sounder(len: number): Float32Array {
  return tone(len, (t) => {
    const e = Math.min(1, t * 400) * Math.min(1, (len - t) * 300);
    return (Math.sin(2 * Math.PI * 700 * t) * 0.7 + Math.sin(2 * Math.PI * 1400 * t) * 0.15) * e + (t < 0.004 ? 0.6 * Math.sin(t * 9000) : 0);
  });
}

export const SFX: Record<string, () => Float32Array> = {
  sfx_click: () => tone(0.05, (t) => Math.sin(2 * Math.PI * 1800 * t) * Math.exp(-t * 90)),
  sfx_pickup: () => {
    const x = new Float32Array(Math.round(0.6 * HZ));
    bell(x, 0, noteHz("E5"), 0.2, 0.4);
    bell(x, Math.round(0.1 * HZ), noteHz("B5"), 0.3, 0.4);
    return x;
  },
  sfx_paper: () => noiseShaped(0.35, 2500, (t) => Math.exp(-t * 6) * (0.6 + 0.4 * Math.sin(t * 90)), 3),
  sfx_dot: () => sounder(0.08),
  sfx_dash: () => sounder(0.24),
  sfx_door: () => {
    const thud = tone(0.5, (t) => Math.sin(2 * Math.PI * (70 - 30 * t) * t) * Math.exp(-t * 9));
    const creak = tone(0.5, (t) => Math.sin(2 * Math.PI * (300 + 80 * Math.sin(t * 13)) * t) * 0.15 * Math.exp(-t * 3) * (t < 0.35 ? 1 : 0));
    return thud.map((v, i) => v + creak[i]!);
  },
  sfx_splash: () => noiseShaped(0.9, 1800, (t) => Math.min(1, t * 30) * Math.exp(-t * 4), 9),
  sfx_parrot: () => tone(0.28, (t) => {
    const f = 1100 + 500 * Math.min(1, t * 8);
    return Math.sin(2 * Math.PI * f * t + 0.8 * Math.sin(2 * Math.PI * 70 * t)) * Math.min(1, t * 60) * Math.exp(-t * 9) * 0.5;
  }),
  sfx_stone: () => {
    const rumble = noiseShaped(1.8, 180, (t) => Math.min(1, t * 4) * Math.exp(-t * 1.4) * 1.6, 21);
    const grind = noiseShaped(1.8, 900, (t) => (0.5 + 0.5 * Math.sin(t * 23)) * Math.exp(-t * 2) * 0.4, 22);
    return rumble.map((v, i) => v + grind[i]!);
  },
  sfx_success: () => {
    const x = new Float32Array(Math.round(1.4 * HZ));
    ["D5", "F#5", "A5", "D6"].forEach((n, i) => bell(x, Math.round(i * 0.11 * HZ), noteHz(n), 0.4, 0.3));
    return x;
  },
};

export const LISTEN_MS = { lead: 400, dot: 115, dash: 250, letter: 190, word: 500 };

// A whole message as one clip: one play() instead of one per symbol, since bursts of plays are a suspect in watch crashes.
export function morseClip(msg: string, code: (ch: string) => string): () => Float32Array {
  return () => {
    const events: [number, boolean][] = [];
    let t = 0;
    for (const ch of msg) {
      if (ch === " ") { t += LISTEN_MS.word; continue; }
      for (const sym of code(ch)) {
        events.push([t, sym === "-"]);
        t += sym === "-" ? LISTEN_MS.dash : LISTEN_MS.dot;
      }
      t += LISTEN_MS.letter;
    }
    const x = new Float32Array(Math.round(((t + 100) / 1000) * HZ));
    for (const [at, dash] of events) {
      const s = sounder(dash ? 0.24 : 0.08);
      const o = Math.round((at / 1000) * HZ);
      for (let i = 0; i < s.length && o + i < x.length; i++) x[o + i] = s[i]!;
    }
    return x;
  };
}

export function buildAudio(dir: string, needed: string[], extra: Record<string, () => Float32Array> = {}): { id: string; file: string; ms: number }[] {
  const out: { id: string; file: string; ms: number }[] = [];
  for (const id of needed) {
    let x: Float32Array;
    if (SFX[id]) x = normalize(SFX[id]!(), 0.7);
    else if (extra[id]) x = normalize(extra[id]!(), 0.7);
    else throw new Error(`no sound ${id}`);
    const file = `${id}.wav`;
    writeFileSync(join(dir, file), wav(x));
    out.push({ id, file, ms: Math.round((x.length * 1000) / HZ) });
  }
  return out;
}
