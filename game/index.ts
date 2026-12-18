import { CLIPPINGS } from "./clips.ts";
import { DIALOGS_CH1, ITEMS_CH1, SCENES_CH1 } from "./ch1.ts";
import { DIALOGS_CH2, ITEMS_CH2, SCENES_CH2 } from "./ch2.ts";
import { DIALOGS_CH3, ITEMS_CH3, SCENES_CH3 } from "./ch3.ts";
import { DIALOGS_CH4, SCENES_CH4 } from "./ch4.ts";
import { go, nell, type Dialog, type Fx, type Script, type Speaker } from "./dsl.ts";

export interface SpeakerDef {
  id: Speaker;
  name: string;
  color: number;
  portrait: string | null;
}

export const SPEAKERS: SpeakerDef[] = [
  { id: "nell", name: "Nell", color: 0xf0a868, portrait: "p_nell" },
  { id: "teo", name: "Teo", color: 0x9ed67a, portrait: "p_teo" },
  { id: "gil", name: "Gil", color: 0xf2d36b, portrait: "p_gil" },
  { id: "kessler", name: "Kessler", color: 0x9cc4f0, portrait: "p_kessler" },
  { id: "anselmo", name: "Padre Anselmo", color: 0xd4b8f0, portrait: "p_anselmo" },
  { id: "hessel", name: "Dr Hessel", color: 0xe6f0ff, portrait: "p_hessel" },
  { id: "marconi", name: "Marconi", color: 0xb8c0c8, portrait: "p_marconi" },
  { id: "warden", name: "The Warden", color: 0xffc84a, portrait: "p_warden" },
];

export const ITEMS = [...ITEMS_CH1, ...ITEMS_CH2, ...ITEMS_CH3];
export const SCENES = [...SCENES_CH1, ...SCENES_CH2, ...SCENES_CH3, ...SCENES_CH4];
export const START_ITEMS = ["scrapbook", "fob"];
export const START_CLIPS = ["termier"];
export const START_SCENE = "station";

const shared: Dialog = {
  id: "shared",
  nodes: {
    after_ch1: [go("ledge", "start")],
    to_ch3: [go("hold", "start")],
    to_ch4: [go("door", "start")],
  },
};

export const DIALOGS: Dialog[] = [...DIALOGS_CH1, ...DIALOGS_CH2, ...DIALOGS_CH3, ...DIALOGS_CH4, shared];

export const FAIL_USE: Script = [nell("I can't see what I'd do with that.")];
export const FAIL_USE_ITEM: Script = [nell("That doesn't go there. Not in this century.")];
export const FAIL_COMBINE: Script = [nell("They don't go together. Like Gil and Teo.")];
export const MORSE_ABORT: Script = [nell("Not yet. I'll get the words straight first.")];

export const TITLE_FX: Fx[] = [
  ["stars", 40, 20, 380, 130, 40],
  ["shimmer", 180, 188, 120, 40, 12],
  ["glow", 179, 182, "glow_amber", 12],
  ["glow", 292, 388, "glow_amber_big", 8],
  ["pulse", 168, 248, 204, 322, 1800],
  ["pulse", 204, 322, 240, 412, 1800],
];

export { CLIPPINGS };
