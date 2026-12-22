import { readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// Plays a solution through mj's debug build and checks every flag it should set. Usage: bun tools/walkthrough.ts [chapter]
const ROOT = join(import.meta.dir, "..");
const meta = JSON.parse(readFileSync(join(ROOT, "gen", "meta.json"), "utf8"));
const MJ = join(process.env.MJ ?? join(ROOT, "../monkeyjump"), "src/cli.ts");

type Step = ["wait", number] | ["use" | "look", string] | ["with", string, string] | ["combine", string, string] | ["choose", string] | ["expect", string] | ["go", string] | ["shot", string];

export const CH1: Step[] = [
  ["use", "station.recorder"], ["expect", "tape_taken"],
  ["combine", "tape", "scrapbook"], ["expect", "decoded"],
  ["look", "station.map"],
  ["use", "station.kessler"], ["expect", "talked_kessler"],
  ["use", "station.telegraph"], ["expect", "kessler_gone"],
  ["use", "station.keys"], ["expect", "key_taken"],
  ["with", "key", "station.drawer"], ["expect", "drawer_open"],
  ["shot", "w_station"],
  ["go", "station.door"],
  ["use", "harbour.teo"], ["choose", "I need a boat to Corvo."], ["choose", "So paint the wall."], ["choose", "Later, Teo."], ["expect", "teo_need_paint"],
  ["shot", "w_harbour"],
  ["go", "harbour.cafe"],
  ["use", "cafe.gil"], ["choose", "I need some paint."], ["choose", "Goodnight, Gil."], ["expect", "gil_deal"],
  ["with", "fob", "cafe.parrot"], ["expect", "parrot_heard"],
  ["shot", "w_cafe"],
  ["go", "cafe.exit"],
  ["with", "paint", "harbour.patch"], ["expect", "mural_done"],
  ["go", "harbour.toChurch"],
  ["use", "sacristy.book"], ["expect", "gois_read"],
  ["with", "telegram", "sacristy.anselmo"], ["expect", "anselmo_warned"],
  ["with", "decoded", "sacristy.anselmo"], ["expect", "coin_got"],
  ["use", "sacristy.hand"], ["expect", "hand_taken"],
  ["shot", "w_sacristy"],
  ["go", "sacristy.door"],
  ["use", "harbour.teo"], ["choose", "I need a boat to Corvo."], ["expect", "ch1_done"],
];

export const CH2: Step[] = [
  ["shot", "w_ledge"],
  ["with", "hand", "ledge.plinth"], ["expect", "hand_placed"],
  ["with", "coin", "ledge.plinth"], ["expect", "coin_placed"],
  ["use", "ledge.sun"], ["expect", "bearing"],
  ["go", "ledge.toCrater"],
  ["look", "caldeirao.lake"], ["expect", "extra_islet"],
  ["use", "caldeirao.fire"], ["expect", "got_charcoal"],
  ["go", "caldeirao.stones"],
  ["with", "charcoal", "tube.relief"], ["expect", "rubbed"],
  ["go", "tube.out"], ["expect", "captured"],
];

export const CH3: Step[] = [
  ["expect", "hold_seen"],
  ["use", "hold.crates"], ["expect", "crates_moved"],
  ["with", "fob", "hold.vent"], ["expect", "vent_open"],
  ["use", "hold.teo"], ["choose", "Can you keep the guard busy?"], ["choose", "Sit tight."], ["expect", "distraction"],
  ["use", "hold.vent"],
  ["look", "cabin.book"], ["expect", "know_2193"],
  ["use", "cabin.locker"], ["choose", "2193"], ["expect", "locker_open"],
  ["go", "cabin.door"], ["choose", "All right. I'll go down with you."], ["expect", "hessel_here"],
];

export const CH4: Step[] = [
  ["wait", 4000],
  ["with", "fob", "door.cable"], ["expect", "warden_spoke"],
  ["with", "rubbing", "door.door"], ["expect", "lock_read"],
  ["with", "coin", "door.door"], ["choose", "Turn the horse to the longest ray"], ["expect", "door_open"],
  ["with", "line", "river.boat"], ["expect", "boat_got"],
  ["use", "river.boat"],
  ["with", "hand", "hall.throne"], ["expect", "hall_door"],
  ["go", "hall.gdoor"],
  ["use", "pillar.lever"], ["choose", "Tap: SHE WILL"], ["wait", 8000], ["shot", "w_algar"],
  ["use", "algar.rope"], ["expect", "epilogue"], ["wait", 9000], ["shot", "w_end"],
];

const USE: [number, number] = [311, 348];
const LOOK: [number, number] = [155, 348];

function hotspot(ref: string): [number, number, string] {
  const [sc, id] = ref.split(".");
  const h = meta.scenes[sc!]?.hotspots[id!];
  if (!h) throw new Error(`no hotspot ${ref}`);
  return h;
}

export function script(steps: Step[]): string {
  // Sound on (the title's second item with no save), so every sound in the game plays in mj too.
  const out = ["storage set autotest true", "wait 800ms", "tap 233 367", "wait 300ms", "tap 233 320", "wait 2s"];
  const flagSeen: string[] = [];
  const IDLE = "until view.idle == 1 30s";
  for (const s of steps) {
    if (s[0] === "use" || s[0] === "look" || s[0] === "go" || s[0] === "with" || s[0] === "combine") out.push(IDLE);
    switch (s[0]) {
      case "use":
      case "look": {
        const [x, y] = hotspot(s[1]);
        const [bx, by] = s[0] === "use" ? USE : LOOK;
        out.push(`tap ${x} ${y}`, "wait 200ms", `tap ${bx} ${by}`, "wait 3500ms");
        break;
      }
      case "go": {
        const [x, y] = hotspot(s[1]);
        out.push(`tap ${x} ${y}`, "wait 6s");
        break;
      }
      case "with": {
        const [x, y] = hotspot(s[2]);
        out.push(`storage set dbg {"hold":${meta.items[s[1]]}}`, "wait 150ms", `tap ${x} ${y}`, "wait 200ms", `tap ${USE[0]} ${USE[1]}`, "wait 4s");
        break;
      }
      case "combine":
        out.push(`storage set dbg {"hold":${meta.items[s[1]]}}`, "wait 150ms", `storage set dbg {"combine":${meta.items[s[2]]}}`, "wait 1500ms");
        break;
      case "choose": {
        const id = meta.strings[s[1]];
        if (id === undefined) throw new Error(`no choice text ${s[1]}`);
        out.push(`storage set dbg {"choose":${id}}`, "wait 1200ms");
        break;
      }
      case "expect": {
        const f = meta.flags[s[1]];
        if (f === undefined) throw new Error(`no flag ${s[1]}`);
        flagSeen.push(s[1]);
        out.push(`expect log /#F ${f}!/`);
        break;
      }
      case "wait":
        out.push(`wait ${s[1]}ms`);
        break;
      case "shot":
        out.push(`shot out/${s[1]}.png`);
        break;
    }
  }
  return out.join("; ");
}

if (import.meta.main) {
  const r = spawnSync("bun", [MJ, "run", ROOT, script([...CH1, ...CH2, ...CH3, ...CH4]), "--frames", "100000"], { stdio: "inherit", cwd: ROOT });
  process.exit(r.status ?? 1);
}
