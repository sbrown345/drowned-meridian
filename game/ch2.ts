import { card, choices, clip, clr, give, go, iff, narr, nell, node, say, set, sfx, shake, take, type Dialog, type Item, type Scene } from "./dsl.ts";

export const ITEMS_CH2: Item[] = [
  {
    id: "chart",
    name: "Marked chart",
    icon: "i_chart",
    look: [nell("Grandad's chart, with the Horseman's line pencilled on it: west-north-west from Corvo, straight through the 1898 grapple point.")],
  },
  {
    id: "charcoal",
    name: "Charcoal",
    icon: "i_charcoal",
    look: [nell("A stick of cold charcoal from a shepherd's fire. Messy, and exactly what an archaeologist would want.")],
  },
  {
    id: "rubbing",
    name: "Charcoal rubbing",
    icon: "i_rubbing",
    look: [nell("A rubbing on the endpaper of Grandad's scrapbook: rays around a ring, every one a different length, and one far longer than the rest, like a pointing finger."), nell("The ring in the middle is exactly the size of the coin.")],
  },
];

const ledge: Scene = {
  id: "ledge",
  bg: "bg_ledge",
  nell: { yFar: 320, hFar: 150, yNear: 455, hNear: 215 },
  walk: [[40, 340], [100, 396], [240, 400], [245, 322], [340, 326], [420, 372], [440, 420], [330, 458], [120, 458], [30, 420]],
  entries: { start: [300, 425, "l"], crater: [90, 420, "r"] },
  enter: [
    iff("!ledge_seen", [
      set("ledge_seen"),
      card("Chapter Two:\nThe Horseman Points West"),
      card("Corvo, the north-west cliff.\nThe next evening."),
      say("teo", "Corvo. Three hundred people, four hundred goats, and the wind never stops talking."),
      nell("And somewhere up here, a horseman with nothing to ride."),
    ]),
  ],
  sprites: [
    { img: "hand_plinth", x: 204, y: 270, when: "hand_placed" },
    { img: "teo_nobrush", x: 286, y: 398 },
  ],
  fx: [
    ["glow", 362, 157, "glow_sun", 0],
    ["shimmer", 300, 180, 160, 110, 16],
    ["gull", 80, 466, 34, 2],
    ["motes", 60, 260, 360, 120, 16],
  ],
  hotspots: [
    {
      id: "plinth",
      name: "Empty plinth",
      rect: [103, 237, 136, 153],
      walk: [250, 408],
      face: "l",
      look: [
        nell("A plinth of black basalt, cut square. Hoof sockets on top for a horse that left four hundred years ago."),
        iff("hand_placed", [nell("And the stone hand, back on its wrist, pointing out to sea.")], [nell("At the front, about where a rider's arm would reach, a wrist-shaped socket.")]),
      ],
      use: [iff(["coin_placed", "!bearing"], [node("sunset")], [nell("It's a plinth. The trick is in what goes on it.")])],
      with: {
        hand: [iff("bearing", [nell("The Horseman has done his job for this century.")], [sfx("stone"), take("hand"), set("hand_placed"), nell("It fits. Of course it fits. Four hundred years, and it fits like a glove.")])],
        coin: [
          iff("bearing", [nell("The Horseman has done his job for this century.")], [iff("!hand_placed", [nell("The coin needs something to sit in. A ring, a palm...")], [
            take("coin"),
            set("coin_placed"),
            nell("The coin sits in the ring carved into the stone palm. Hole, finger, horizon."),
            nell("But the sun's still too high. The Horseman only works at sunset."),
          ])]),
        ],
      },
    },
    {
      id: "sun",
      name: "Setting sun",
      rect: [334, 128, 56, 56],
      look: [nell("The sun, sliding down toward the sea. Twenty minutes, maybe.")],
      use: [iff("bearing", [nell("Gone for today. It did its job.")], [iff("!coin_placed", [nell("I can't hurry the sun. I can only be ready for it.")], [node("sunset")])])],
    },
    {
      id: "sea",
      name: "The Atlantic",
      rect: [300, 200, 150, 80],
      look: [nell("The Atlantic, gold and enormous. Somewhere out there, Hessel's white ship, keeping a polite distance.")],
      use: [nell("It's a long way down and a longer way across.")],
    },
    {
      id: "goat",
      name: "Goat",
      rect: [352, 295, 90, 68],
      walk: [345, 360],
      face: "r",
      look: [nell("A goat. It looks very much like Teo's goat.")],
      use: [say("teo", "That is NOT my goat. That goat has a Corvo face.")],
    },
    {
      id: "windmill",
      name: "Windmill",
      rect: [40, 85, 90, 110],
      look: [nell("A Corvo windmill with its cloth sails furled. Corvo grinds its own corn and keeps its own counsel.")],
      use: [nell("Some other day, windmill.")],
    },
    {
      id: "teo",
      name: "Teo Brum",
      rect: [258, 226, 56, 172],
      walk: [330, 420],
      face: "l",
      kind: "talk",
      look: [nell("Teo, holding his cap on against the wind and pretending he isn't nervous. He's brought his lucky paintbrush. He brings it everywhere now.")],
      use: [node("teo_corvo")],
      with: { coin: [say("teo", "Put it in the stone man's hand. What else is a hand for?")] },
    },
    {
      id: "toCrater",
      name: "Path to the Caldeirão",
      rect: [40, 330, 58, 78],
      walk: [70, 400],
      kind: "exit",
      look: [nell("The path inland, up to the crater.")],
      use: [iff("bearing", [go("caldeirao", "start")], [nell("Not before sunset. The Horseman's only got one trick, and it's a sunset trick.")])],
    },
  ],
};

const caldeirao: Scene = {
  id: "caldeirao",
  bg: "bg_caldeirao",
  nell: { yFar: 340, hFar: 150, yNear: 455, hNear: 205 },
  walk: [[175, 352], [260, 342], [330, 332], [420, 346], [440, 420], [330, 458], [120, 458], [30, 420], [40, 382], [175, 382]],
  entries: { start: [380, 410, "l"], tube: [330, 362, "l"] },
  enter: [
    iff("!crater_seen", [
      set("crater_seen"),
      card("The Caldeirão.\nDawn."),
      nell("Teo's minding the boat. 'Caves are for bats and Germans,' he says."),
    ]),
  ],
  fx: [
    ["shimmer", 70, 200, 360, 120, 18],
    ["motes", 60, 160, 340, 140, 22],
    ["gull", 60, 466, 26, 6],
  ],
  hotspots: [
    {
      id: "lake",
      name: "Crater lake",
      rect: [250, 192, 190, 70],
      look: [
        nell("A lake in the crater, with little green islets. Everyone on Corvo says the islets are a map of the Azores."),
        iff("!extra_islet", [
          nell("Nine islands in the Azores. Let me count the islets..."),
          nell("...eight, nine, ten. Ten."),
          nell("One too many. Up at the north-west, with a dark mouth at the waterline."),
          set("extra_islet"),
          clip("hybrasil"),
        ]),
      ],
      use: [nell("I'm not swimming in a volcano.")],
    },
    {
      id: "islet",
      name: "Tenth islet",
      rect: [130, 172, 118, 60],
      when: "extra_islet",
      look: [nell("The islet that isn't on any map. There's a cave mouth at the waterline, black as an ink pot.")],
      use: [nell("The stepping stones lead toward it.")],
    },
    {
      id: "stones",
      name: "Stepping stones",
      rect: [262, 236, 96, 92],
      walk: [335, 362],
      kind: "exit",
      look: [nell("Flat stones in a line across the shallows. Too regular to be an accident.")],
      use: [go("tube", "start")],
    },
    {
      id: "hut",
      name: "Shepherd's hut",
      rect: [30, 270, 140, 95],
      walk: [150, 400],
      face: "l",
      look: [nell("A shepherd's hut of black stone. A tally of goats scratched by the door, and one mark that looks like a horse.")],
      use: [nell("Empty, apart from a smell of goat that will outlive us all.")],
    },
    {
      id: "fire",
      name: "Cold fire pit",
      rect: [165, 362, 82, 40],
      walk: [270, 400],
      face: "l",
      kind: "take",
      look: [nell("A cold fire pit, full of charcoal.")],
      use: [iff("got_charcoal", [nell("I've got plenty.")], [sfx("pickup"), give("charcoal"), set("got_charcoal"), nell("A stick of charcoal. If I find anything carved, I can take a rubbing.")])],
    },
  ],
};

const tube: Scene = {
  id: "tube",
  bg: "bg_tube",
  nell: { yFar: 315, hFar: 150, yNear: 455, hNear: 205 },
  walk: [[60, 380], [170, 320], [330, 315], [400, 350], [430, 420], [330, 458], [120, 458], [40, 430]],
  entries: { start: [200, 410, "r"] },
  enter: [iff("!tube_seen", [set("tube_seen"), nell("A lava tube. Warm air breathing up out of the dark, like something asleep.")])],
  fx: [
    ["glow", 270, 252, "glow_amber_big", 8],
    ["motes", 80, 120, 300, 200, 18],
  ],
  hotspots: [
    {
      id: "steps",
      name: "Giant steps",
      rect: [95, 210, 145, 95],
      walk: [180, 330],
      look: [nell("Steps cut into the rock, every one of them knee-high. Made for legs twice as long as mine."), clip("lovelock")],
      use: [nell("They go down. A long way down. Not yet.")],
    },
    {
      id: "femur",
      name: "Enormous bone",
      rect: [36, 318, 124, 52],
      walk: [140, 385],
      face: "l",
      look: [nell("A thigh bone as long as an oar."), nell("Whoever this was, they'd have to stoop in Horta.")],
      use: [nell("No. He's earned his rest.")],
    },
    {
      id: "relief",
      name: "Bronze relief",
      rect: [345, 168, 76, 98],
      walk: [350, 370],
      face: "r",
      look: [nell("A bronze plate, green with age: ten rays around a ring. Each ray a different length."), nell("It's a lock. Or a picture of one.")],
      use: [nell("I can't carry a bronze plate. I can carry a picture of it.")],
      with: {
        charcoal: [
          sfx("paper"),
          narr("Nell tears the blank endpaper from Grandad's scrapbook, presses it to the bronze, and rubs."),
          take("charcoal"),
          give("rubbing"),
          set("rubbed"),
          nell("Ten rays, all different lengths. A key nobody's carried for eleven thousand years. Sorry about the endpaper, Grandad."),
        ],
      },
    },
    {
      id: "bands",
      name: "Banded rock",
      rect: [20, 90, 90, 110],
      look: [nell("Bands of red scoria, black basalt and white trachyte. Plato's three stones. Grandad would have wept.")],
      use: [nell("Rock is rock. Even very significant rock.")],
    },
    {
      id: "out",
      name: "Back to the daylight",
      rect: [110, 128, 92, 82],
      walk: [170, 330],
      kind: "exit",
      look: [nell("Back up, out through the islet.")],
      use: [
        iff("!rubbed", [nell("Back to the daylight for now."), go("caldeirao", "tube")], [
          narr("At the cave mouth, the morning light is full of men in grey."),
          say("hessel", "Fräulein Tregarthen. Your grandfather's handwriting is dreadful, but his granddaughter is punctual."),
          nell("Dr Hessel, I presume."),
          say("hessel", "You presume correctly. Hans, her satchel, please."),
          narr("They take the coin, the stone hand, the rubbing and the chart. They leave her the scrapbook. Nobody ever confiscates a scrapbook."),
          take("coin"),
          take("hand"),
          take("rubbing"),
          take("chart"),
          set("captured"),
          node("to_ch3"),
        ]),
      ],
    },
  ],
};

export const SCENES_CH2: Scene[] = [ledge, caldeirao, tube];

export const DIALOGS_CH2: Dialog[] = [
  {
    id: "teo_corvo",
    nodes: {
      sunset: [
        narr("Nell crouches behind the plinth, one eye to the hole in the coin, and waits."),
        narr("At the last of the light a thread of sun runs through the coin, along the stone finger, and out across the sea."),
        shake(400),
        sfx("success"),
        nell("West-north-west. A touch north."),
        nell("I've drawn that line before. On Grandad's chart. Five hundred miles out on it is the 1898 grapple point."),
        say("teo", "My grandmother is going to be unbearable about this. And she's dead."),
        set("bearing"),
        give("chart"),
        take("hand"),
        take("coin"),
        give("hand"),
        give("coin"),
        clr("hand_placed"),
        clr("coin_placed"),
        nell("I'm not leaving these for Hessel."),
      ],
      teo_corvo: [
        choices([
          {
            text: "Why do they call him the Horseman?",
            once: true,
            then: [
              say("teo", "Because he sat on a horse, senhora. We are simple people."),
              say("teo", "The king's men came to take him to Lisbon. He broke. Head, arm, a bit of horse. They say the pieces sank in a storm."),
              nell("Not all of them."),
            ],
            next: "teo_corvo",
          },
          {
            text: "What's up in the crater?",
            once: true,
            then: [say("teo", "The Caldeirão. Lakes. My grandmother said the lakes are a map, and the map has a mistake in it."), set("know_lakes")],
            next: "teo_corvo",
          },
          {
            text: "Has the white ship followed us?",
            once: true,
            then: [say("teo", "Since Faial. Far back, lights off. Your Dr Hessel is not stupid. She lets us do the walking.")],
            next: "teo_corvo",
          },
          {
            text: "What do I put on the plinth?",
            when: "!bearing",
            then: [iff("hand_placed", [say("teo", "The hand is a hand. Hands hold things. You have a thing with a hole in it, no?")], [say("teo", "You carried a stone hand all the way from Faial. I am only a harpooner, but...")])],
            next: "teo_corvo",
          },
          { text: "Let's keep moving.", then: [say("teo", "Moving is good. Standing still on Corvo, the wind takes your hat.")] },
        ]),
      ],
    },
  },
];
