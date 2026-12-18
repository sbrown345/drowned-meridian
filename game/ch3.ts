import { card, choices, clip, give, go, iff, narr, nell, node, say, set, sfx, type Dialog, type Item, type Scene } from "./dsl.ts";

export const ITEMS_CH3: Item[] = [
  {
    id: "line",
    name: "Whaling line",
    icon: "i_line",
    look: [nell("Teo's tarred whaling line with a small iron hook. The Germans didn't think a rope counted as a weapon.")],
  },
];

const hold: Scene = {
  id: "hold",
  bg: "bg_hold",
  bgAlt: [{ img: "bg_hold_moved", when: "crates_moved" }],
  nell: { yFar: 330, hFar: 165, yNear: 455, hNear: 210 },
  walk: [[40, 400], [90, 380], [280, 372], [300, 330], [440, 335], [440, 420], [330, 458], [120, 458], [30, 430]],
  entries: { start: [240, 420, "r"] },
  enter: [
    iff("!hold_seen", [
      set("hold_seen"),
      card("Chapter Three:\nNordlicht"),
      card("The hold of the Nordlicht.\nNight."),
      say("teo", "They took my harpoon. They took my boat. They gave me soup. The soup was not good."),
      nell("They took the coin, the hand, the rubbing, the chart. They're in Hessel's cabin, I'd bet my boots."),
      say("teo", "They did not take my whaling line. A German thinks a rope is just a rope. Here. You are the clever one."),
      give("line"),
    ]),
  ],
  sprites: [{ img: "teo_nobrush", x: 300, y: 420 }],
  fx: [
    ["glow", 210, 125, "glow_amber", 12],
    ["motes", 120, 90, 240, 200, 16],
  ],
  hotspots: [
    {
      id: "crates",
      name: "Ballast crates",
      rect: [85, 235, 190, 135],
      walk: [180, 395],
      look: [iff("crates_moved", [nell("Two crates stacked under the ventilator. A staircase for the desperate.")], [nell("Crates of iron shot. Ballast for the bathysphere, so it sinks when they want and stops when they want.")])],
      use: [
        iff("crates_moved", [nell("They're where I want them.")], [
          nell("Teo! Help me shift these."),
          say("teo", "Lifting heavy things in the dark for a crazy Englishwoman. My mother warned me."),
          nell("Cornish."),
          say("teo", "My mother didn't know the difference either."),
          sfx("door"),
          narr("Two crates, one on the other, under the ventilator."),
          set("crates_moved"),
        ]),
      ],
    },
    {
      id: "vent",
      name: "Ventilator grille",
      rect: [45, 98, 76, 74],
      walk: [110, 390],
      face: "l",
      look: [
        nell("A round ventilator grille, high on the wall. Too narrow for Teo, almost too narrow for me."),
        iff("!vent_open", [nell("Four slotted screws hold the grille on.")]),
      ],
      use: [
        iff("!crates_moved", [nell("Too high to reach.")], [
          iff("!vent_open", [nell("Four screws. I need something flat and stubborn.")], [
            iff("!distraction", [nell("If I start clanging about in the duct, the guard will hear. I need him busy.")], [
              narr("Nell climbs the crates and wriggles into the duct, elbows first, in the dark."),
              go("cabin", "vent"),
            ]),
          ]),
        ]),
      ],
      with: {
        fob: [
          iff("!crates_moved", [nell("I'd need to reach it first.")], [
            iff("vent_open", [nell("Already open.")], [
              nell("Grandad's fob has a flat little key-arm. Exactly a screw-slot wide."),
              sfx("click"),
              set("vent_open"),
              nell("Four screws. Grandad, you'd be proud. Or you'd be appalled. Either way, I'm in."),
            ]),
          ]),
        ],
      },
    },
    {
      id: "door",
      name: "Steel door",
      rect: [350, 140, 100, 195],
      walk: [340, 360],
      face: "r",
      look: [nell("A steel door with a barred window. Beyond it, a guard playing Patience on an upturned bucket. Badly.")],
      use: [say("narr", "From beyond the door: 'Ruhe da drinnen!' Quiet in there.")],
    },
    {
      id: "guard",
      name: "Guard",
      rect: [368, 168, 48, 50],
      walk: [340, 360],
      face: "r",
      kind: "talk",
      look: [nell("A young guard with a big moustache he's still growing into. He keeps losing at Patience.")],
      use: [nell("Excuse me? You're putting a red seven on a red eight."), say("narr", "The guard looks at his cards. Then at Nell. Then he moves the seven, very slowly.")],
    },
    {
      id: "hatch",
      name: "Hatch",
      rect: [282, 80, 48, 240],
      look: [nell("A ladder up to a hatch. Bolted from the deck side, naturally.")],
      use: [nell("Bolted. And there's half a ship's company on the other side of it.")],
    },
    {
      id: "teo",
      name: "Teo Brum",
      rect: [272, 248, 56, 172],
      walk: [245, 430],
      face: "r",
      kind: "talk",
      look: [nell("Teo, standing among the crates with the dignity of a deposed king. They let him keep his lucky paintbrush.")],
      use: [node("teo_hold")],
    },
  ],
};

const cabin: Scene = {
  id: "cabin",
  bg: "bg_cabin",
  nell: { yFar: 345, hFar: 165, yNear: 455, hNear: 205 },
  walk: [[40, 360], [130, 345], [350, 350], [372, 395], [360, 440], [300, 458], [130, 458], [30, 420]],
  entries: { vent: [200, 410, "r"], start: [200, 410, "r"] },
  enter: [iff("!cabin_seen", [set("cabin_seen"), narr("The duct ends in a grille over a cabin. The cabin is empty. For now."), nell("Hessel's cabin. Her desk, her books, her locker.")])],
  sprites: [{ img: "hessel", x: 92, y: 424, when: "hessel_here" }],
  fx: [
    ["glow", 176, 226, "glow_amber_big", 6],
    ["shimmer", 160, 125, 44, 40, 3],
  ],
  hotspots: [
    {
      id: "door",
      name: "Cabin door",
      rect: [18, 140, 58, 200],
      walk: [70, 390],
      face: "l",
      kind: "exit",
      look: [nell("The door out to the deck.")],
      use: [
        iff("!locker_open", [nell("Out there is a ship full of Germans. I want my things back first.")], [
          sfx("door"),
          set("hessel_here"),
          say("hessel", "Sit down, Fräulein. You have your trinkets back. Good. You will need them."),
          node("hessel_offer"),
        ]),
      ],
    },
    {
      id: "book",
      name: "Old book",
      rect: [180, 232, 80, 34],
      walk: [215, 365],
      look: [
        nell("A Dutch-printed book in Old Frisian: the Oera Linda Book. Hessel's underlined one line three times."),
        narr("...in the year 2193 before Christ, the land of Atland sank beneath the waves..."),
        set("know_2193"),
        clip("oeralinda"),
        nell("2193. She's written it in the margin, too. Twice. And on the blotter."),
      ],
      use: [nell("I'd rather not take her bedtime reading.")],
    },
    {
      id: "vase",
      name: "Owl-headed vase",
      rect: [252, 208, 42, 50],
      walk: [270, 365],
      look: [nell("An owl-headed clay vase. 'Paul Schliemann' claimed one held a plate inscribed 'From King Chronos of Atlantis'."), clip("schliemann"), nell("Either the hoax was true, or Hessel paid a fortune for a fake of a fake.")],
      use: [nell("Empty. No metal plate. No King Chronos.")],
    },
    {
      id: "board",
      name: "Pin-board",
      rect: [300, 118, 92, 84],
      look: [nell("Newspaper clippings: a man tunnelling under Los Angeles for a city of gold tablets. A cavern in the Grand Canyon."), clip("shufelt"), clip("kinkaid"), nell("She's been collecting the same things Grandad did. Different conclusions. I copy the dates into his scrapbook.")],
      use: [nell("Stealing her clippings would be petty. Satisfying, but petty.")],
    },
    {
      id: "idol",
      name: "Black idol",
      rect: [108, 148, 46, 60],
      walk: [130, 370],
      face: "l",
      look: [nell("A black basalt figure, ten inches high. A label: 'P.H.F., from H.R.H., 1921'."), clip("fawcett"), nell("Fawcett's idol. Or its twin. Black stone, Plato's black stone.")],
      use: [nell("I'm not touching it. Its last owner walked into the jungle and never came out.")],
    },
    {
      id: "locker",
      name: "Steel locker",
      rect: [372, 165, 80, 220],
      walk: [350, 410],
      face: "r",
      look: [iff("locker_open", [nell("Open, and empty of my things.")], [nell("A steel locker with a four-dial combination lock. My things are in there. I'd put money on it, if they'd left me any.")])],
      use: [iff("locker_open", [nell("Nothing else of mine in there.")], [node("locker")])],
    },
    {
      id: "porthole",
      name: "Porthole",
      rect: [154, 108, 54, 64],
      look: [nell("Black sea. Somewhere out there, I hope, a whaleboat and a very wet harpooner.")],
      use: [nell("Too small even for me. Hessel's ship was designed by someone who'd met me.")],
    },
  ],
};

export const SCENES_CH3: Scene[] = [hold, cabin];

export const DIALOGS_CH3: Dialog[] = [
  {
    id: "teo_hold",
    nodes: {
      teo_hold: [
        choices([
          {
            text: "Are you hurt?",
            once: true,
            then: [say("teo", "Only my pride. And my harpoon. Mostly my pride."), nell("Your pride will grow back.")],
            next: "teo_hold",
          },
          {
            text: "Can you keep the guard busy?",
            when: ["vent_open", "!distraction"],
            then: [
              say("teo", "Busy? I will sing him the Ballad of the Pico Whalers. Forty-one verses. In each verse, somebody dies."),
              set("distraction"),
              narr("Teo begins to sing. The guard begins to suffer."),
            ],
            next: "teo_hold",
          },
          {
            text: "How do we get out of here?",
            when: "!vent_open",
            then: [say("teo", "Up. Everything on a ship is up. Except the bottom, and we don't want to go there.")],
            next: "teo_hold",
          },
          { text: "Sit tight.", then: [say("teo", "I am a whaler. Sitting tight in a small dark place is the whole job.")] },
        ]),
      ],
    },
  },
  {
    id: "locker",
    nodes: {
      locker: [
        nell("Four dials, numbers nought to nine. A year, if I know Hessel."),
        choices([
          { text: "1755", then: [sfx("click"), nell("Click. Nothing. Not Lisbon, then.")], next: "locker" },
          { text: "1898", then: [sfx("click"), nell("Click. Nothing. She doesn't care about Grandad's year.")], next: "locker" },
          { text: "1912", then: [sfx("click"), nell("Click. Nothing. Not the Schliemann hoax.")], next: "locker" },
          {
            text: "2193",
            then: [iff("!know_2193", [sfx("click"), nell("Click. Nothing. I'm only guessing. Hessel picks her numbers from her reading, not from the air.")], [
              sfx("door"),
              nell("Atland sank in 2193 BC. Of course."),
              give("coin"),
              give("hand"),
              give("rubbing"),
              give("chart"),
              set("locker_open"),
              nell("Coin, hand, rubbing, chart. Hello, old friends."),
            ])],
          },
          { text: "Leave it.", then: [] },
        ]),
      ],
      hessel_offer: [
        choices([
          {
            text: "What do you want with the heart?",
            once: true,
            then: [
              say("hessel", "Proof. My people are told we are nobody, from nowhere. I will show them they came from the sea's own kings."),
              nell("And if you're wrong?"),
              say("hessel", "Then I will have a very old stone. Either way, I will have something no one else has."),
            ],
            next: "hessel_offer",
          },
          {
            text: "Why do you need me?",
            once: true,
            then: [say("hessel", "Because the thing in the wire speaks your grandfather's private code, and I do not. It will not talk to me. It talks to you.")],
            next: "hessel_offer",
          },
          {
            text: "Where's Teo?",
            once: true,
            then: [say("hessel", "The moment you were in the duct, your harpooner broke the hold door with a crate of ballast, put my guard in the bilge and went over the side with a cork float. He will drown, or he will not.")],
            next: "hessel_offer",
          },
          {
            text: "All right. I'll go down with you.",
            then: [
              say("hessel", "Good. Your diving dress is in the stores. Hans will fit you. The Thule goes down at dawn."),
              nell("And when we get there?"),
              say("hessel", "When we get there, Fräulein, you will knock."),
              node("to_ch4"),
            ],
          },
          { text: "Not yet.", then: [say("hessel", "Take your time, Fräulein. The sea has. I will be here when you open the door again.")] },
        ]),
      ],
    },
  },
];
