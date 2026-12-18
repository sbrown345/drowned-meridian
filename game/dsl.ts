export type Speaker = "nell" | "teo" | "gil" | "kessler" | "anselmo" | "hessel" | "marconi" | "warden" | "narr";

// A condition: "flag", "!flag", "+item", "-item", or a list of them (all must hold).
export type Cond = string | string[];

export type Step =
  | ["say", Speaker, string]
  | ["set", string]
  | ["clr", string]
  | ["give", string]
  | ["take", string]
  | ["go", string, string]
  | ["if", Cond, Script, Script]
  | ["node", string]
  | ["choices", Choice[]]
  | ["morse", string]
  | ["listen", string]
  | ["sfx", string]
  | ["clip", string]
  | ["wait", number]
  | ["walk", number, number]
  | ["face", "l" | "r"]
  | ["card", string]
  | ["shake", number]
  | ["end"]
  | ["hold", string]
  | ["scrap"];

export type Script = Step[];

export interface Choice {
  text: string;
  when?: Cond;
  once?: boolean;
  then: Script;
  next?: string;
}

export type Kind = "use" | "talk" | "take" | "exit";

export interface Hotspot {
  id: string;
  name: string;
  rect: [number, number, number, number];
  walk?: [number, number];
  face?: "l" | "r";
  kind?: Kind;
  when?: Cond;
  look: Script;
  use?: Script;
  with?: Record<string, Script>;
}

export interface Sprite {
  img: string;
  patch?: [number, number, number, number];
  size?: [number, number];
  lit?: boolean;
  height?: number;
  alt?: string;
  animMs?: number;
  x: number;
  y: number;
  when?: Cond;
  front?: boolean;
}

export type Fx =
  | ["glow", number, number, string, number]
  | ["shimmer", number, number, number, number, number]
  | ["motes", number, number, number, number, number]
  | ["tape", number, number, number, number]
  | ["gull", number, number, number, number]
  | ["candle", number, number]
  | ["pulse", number, number, number, number, number]
  | ["stars", number, number, number, number, number];

export interface Scene {
  id: string;
  bg: string;
  // Swapped in for bg while its condition holds; the first match wins. Painted to line up with bg.
  bgAlt?: { img: string; when: Cond }[];
  suit?: boolean;
  nell: { yFar: number; hFar: number; yNear: number; hNear: number } | null;
  walk: [number, number][];
  entries: Record<string, [number, number, "l" | "r"]>;
  enter?: Script;
  sprites?: Sprite[];
  fx?: Fx[];
  hotspots: Hotspot[];
}

export interface Item {
  id: string;
  name: string;
  icon: string;
  look: Script;
  with?: Record<string, Script>;
}

export interface Clipping {
  id: string;
  title: string;
  text: string;
  note: string;
}

export interface Dialog {
  id: string;
  nodes: Record<string, Script>;
}

export const say = (who: Speaker, text: string): Step => ["say", who, text];
export const nell = (text: string): Step => ["say", "nell", text];
export const narr = (text: string): Step => ["say", "narr", text];
export const set = (f: string): Step => ["set", f];
export const clr = (f: string): Step => ["clr", f];
export const give = (i: string): Step => ["give", i];
export const take = (i: string): Step => ["take", i];
export const go = (scene: string, entry = "start"): Step => ["go", scene, entry];
export const iff = (c: Cond, then: Script, otherwise: Script = []): Step => ["if", c, then, otherwise];
export const node = (name: string): Step => ["node", name];
export const choices = (cs: Choice[]): Step => ["choices", cs];
export const morse = (msg: string): Step => ["morse", msg];
export const listen = (msg: string): Step => ["listen", msg];
export const sfx = (s: string): Step => ["sfx", s];
export const clip = (c: string): Step => ["clip", c];
export const wait = (ms: number): Step => ["wait", ms];
export const walk = (x: number, y: number): Step => ["walk", x, y];
export const face = (d: "l" | "r"): Step => ["face", d];
export const card = (t: string): Step => ["card", t];
export const shake = (ms: number): Step => ["shake", ms];
export const end = (): Step => ["end"];
export const scrap = (): Step => ["scrap"];
