import { card, choices, clip, end, go, iff, listen, morse, narr, nell, node, say, set, sfx, shake, take, type Dialog, type Scene } from "./dsl.ts";

const door: Scene = {
  id: "door",
  bg: "bg_door",
  suit: true,
  nell: { yFar: 345, hFar: 160, yNear: 455, hNear: 200 },
  walk: [[40, 400], [110, 345], [350, 345], [430, 380], [440, 420], [330, 458], [120, 458], [30, 430]],
  entries: { start: [120, 420, "r"] },
  enter: [
    iff("!door_seen", [
      set("door_seen"),
      card("Chapter Four:\nThe Drowned Meridian"),
      card("Seventeen hundred fathoms.\nThe grapple point."),
      nell("Lead boots, a brass helmet, and a hose all the way up to the surface. Grandad, I'm standing where your hook came down."),
      say("hessel", "(over the telephone line) Well, Fräulein? Knock."),
    ]),
  ],
  fx: [
    ["motes", 40, 40, 380, 380, 40],
    ["glow", 366, 120, "glow_cool", 6],
    ["shimmer", 140, 60, 240, 300, 8],
  ],
  hotspots: [
    {
      id: "cable",
      name: "Telegraph cable",
      rect: [300, 368, 90, 50],
      walk: [300, 410],
      face: "l",
      look: [nell("The 1898 cable, draped over the door and down into a crack beside it. The Warden's ear. Thirty-nine years of everybody's telegrams.")],
      use: [nell("I could tap on it. I'd need something that clicks.")],
      with: {
        fob: [
          iff("warden_spoke", [nell("It's said what it had to say.")], [
            nell("Grandad's fob against the armour of the cable. Let's see who's listening."),
            morse("NELL"),
            listen("COME IN NELL"),
            set("warden_spoke"),
            nell("It answered. Thirty-nine years of eavesdropping, and it answered me."),
          ]),
        ],
      },
    },
    {
      id: "door",
      name: "Bronze door",
      rect: [140, 60, 190, 220],
      walk: [235, 380],
      look: [nell("A bronze door three storeys high, in the flank of a drowned mountain. A great star of rays around a ring at its heart.")],
      use: [nell("Knocking seems rude, and I'd need a very long arm.")],
      with: {
        rubbing: [
          iff("lock_read", [nell("I've matched it already.")], [
            nell("The rubbing matches the lock: every ray a different length, one longer than the rest... and a ring in the middle, exactly coin-sized."),
            set("lock_read"),
          ]),
        ],
        coin: [
          iff("!lock_read", [nell("Where would it even go? I need to understand the lock first.")], [
            iff("!warden_spoke", [nell("I'd rather someone inside knew I was coming.")], [
              node("door_lock"),
            ]),
          ]),
        ],
      },
    },
    {
      id: "grapnel",
      name: "Old grapnel",
      rect: [240, 280, 72, 70],
      walk: [270, 395],
      look: [nell("Grandad's grapnel. 1898. Still hooked through the door ring, after all these years."), nell("He said it caught on something that pulled back.")],
      use: [nell("Forty years. You can let go now.")],
    },
    {
      id: "sphere",
      name: "Bathysphere",
      rect: [318, 66, 104, 104],
      look: [nell("The Thule, hanging on its cable. Hessel's face at the porthole, green in the instrument light.")],
      use: [say("hessel", "(over the telephone) I am not paying you to wave, Fräulein.")],
    },
  ],
};

const river: Scene = {
  id: "river",
  bg: "bg_river",
  bgAlt: [{ img: "bg_river_tied", when: "boat_got" }],
  nell: { yFar: 320, hFar: 150, yNear: 455, hNear: 200 },
  walk: [[150, 340], [322, 336], [300, 380], [270, 420], [320, 458], [150, 458], [120, 410], [150, 380]],
  entries: { start: [230, 440, "r"] },
  enter: [
    iff("!river_seen", [
      set("river_seen"),
      narr("Past the door, a sloping tunnel climbs out of the water into air. Nell climbs out of the helmet, the lead boots and the canvas suit, and leaves them by the water."),
      nell("Air. Warm. It smells of sulphur and... roses?"),
    ]),
  ],
  fx: [
    ["shimmer", 0, 220, 466, 90, 20],
    ["glow", 90, 330, "glow_amber", 10],
    ["glow", 160, 170, "glow_cool", 4],
    ["glow", 400, 195, "glow_cool", 4],
    ["motes", 40, 80, 380, 260, 24],
  ],
  hotspots: [
    {
      id: "hot",
      name: "Hot spring",
      rect: [10, 290, 170, 90],
      walk: [175, 360],
      face: "l",
      look: [nell("Hot water from the rock, steaming. Plato said the kings had two fountains, one hot and one cold.")],
      use: [nell("Lovely for a bath. Some other millennium.")],
    },
    {
      id: "cold",
      name: "Cold spring",
      rect: [270, 295, 170, 90],
      walk: [300, 360],
      face: "r",
      look: [nell("And here's the cold one. Plato, you old liar. You weren't lying.")],
      use: [nell("Ice-cold. My hands needed that.")],
    },
    {
      id: "boat",
      name: "Gold reed boat",
      rect: [140, 215, 200, 115],
      walk: [235, 348],
      look: [iff("boat_got", [nell("The gold boat, tied up at the bank on Teo's line. Waiting.")], [nell("A slim boat of reeds under gold leaf, turning slowly in the current. It's come loose from wherever it was tied.")])],
      use: [
        iff("boat_got", [narr("The gold boat carries her across the black river without a sound."), go("hall", "start")], [nell("It's out of reach, and that water is black as ink.")]),
      ],
      with: {
        line: [
          iff("boat_got", [nell("It's tied already.")], [
            narr("Teo's whaling line, one good throw, and the hook bites into the reeds."),
            set("boat_got"),
            nell("Teo would have said something about whaling. I'll say it for him: 'Ha!'"),
          ]),
        ],
      },
    },
    {
      id: "river",
      name: "Black river",
      rect: [0, 222, 150, 78],
      look: [nell("Black water, fast and silent. Under the Atlantic, there's a river. Of course there is.")],
      use: [nell("Not without gills.")],
    },
    {
      id: "arch",
      name: "Great arch",
      rect: [200, 50, 165, 160],
      look: [nell("An arch on the far bank, banded red, white and black. Big enough for a giant to walk through without stooping.")],
      use: [nell("I need to get across first.")],
    },
  ],
};

const hall: Scene = {
  id: "hall",
  bg: "bg_hall",
  bgAlt: [{ img: "bg_hall_open", when: "hall_door" }],
  nell: { yFar: 300, hFar: 140, yNear: 455, hNear: 205 },
  walk: [[60, 350], [190, 300], [300, 300], [420, 350], [440, 420], [330, 458], [120, 458], [30, 420]],
  entries: { start: [120, 420, "r"] },
  enter: [iff("!hall_seen", [set("hall_seen"), nell("Oh."), nell("Oh, Grandad. You should be here.")])],
  fx: [
    ["glow", 233, 200, "glow_amber_big", 4],
    ["motes", 60, 60, 340, 280, 26],
  ],
  hotspots: [
    {
      id: "kings",
      name: "Nine kings",
      rect: [10, 225, 170, 105],
      look: [
        nell("Nine thrones. Nine skeletons, twelve feet tall, slumped in dust that was once blue robes."),
        nell("Plato said the kings judged each other at night, by the embers, in azure robes. They're still sitting in judgement."),
        clip("lovelock"),
      ],
      use: [nell("No. I'm a guest here.")],
    },
    {
      id: "throne",
      name: "Empty throne",
      rect: [250, 222, 82, 108],
      walk: [300, 350],
      face: "r",
      look: [nell("The tenth throne. Empty. Its armrest is carved as an open palm, with a wrist-socket in it."), nell("The eldest's chair. He went somewhere else.")],
      use: [nell("I'm not sitting on a king's throne. It's the first rule of adventuring.")],
      with: {
        hand: [
          sfx("stone"),
          take("hand"),
          narr("The stone hand clicks into the armrest, finger pointing at the great door."),
          shake(1200),
          set("hall_door"),
          nell("The Horseman was never a horseman. He was the eldest king, riding west on his own monument."),
        ],
      },
    },
    {
      id: "ceiling",
      name: "Ivory ceiling",
      rect: [100, 46, 270, 50],
      look: [nell("A ceiling of carved ivory: elephants, hundreds of them. Plato said Atlantis had elephants. Nobody believed that bit either.")],
      use: [nell("Out of reach, and I'd only get dust on it.")],
    },
    {
      id: "gdoor",
      name: "Giants' door",
      rect: [188, 128, 76, 148],
      walk: [225, 320],
      kind: "exit",
      look: [iff("hall_door", [nell("Open. There's a light beyond it, red-gold, pulsing like a slow heart.")], [nell("A door for giants. It'd take a hundred of me to shift it.")])],
      use: [iff("hall_door", [go("pillar", "start")], [nell("Too heavy for a hundred of me. There must be a way to ask it nicely.")])],
    },
  ],
};

const pillar: Scene = {
  id: "pillar",
  bg: "bg_pillar",
  bgAlt: [{ img: "bg_pillar_after", when: "hessel_bears" }],
  nell: { yFar: 375, hFar: 160, yNear: 455, hNear: 195 },
  walk: [[40, 395], [200, 375], [260, 390], [280, 458], [120, 458], [30, 430]],
  entries: { start: [70, 425, "r"] },
  enter: [
    iff("!pillar_seen", [
      set("pillar_seen"),
      set("hessel_here"),
      nell("The Warden."),
      narr("Footsteps behind her. Dr Hessel, still dripping from the bathysphere's lock and the black river, pistol first."),
      say("hessel", "Thank you, Fräulein. That will be all the sightseeing."),
      say("hessel", "The lever on the pillar. Tap the words your grandfather would have tapped. Ask it for the heart."),
    ]),
  ],
  sprites: [{ img: "hessel_aim", x: 330, y: 456, when: ["hessel_here", "!hessel_bears"] }],
  fx: [
    ["glow", 318, 233, "glow_heart", 10],
    ["glow", 130, 220, "glow_amber_big", 8],
    ["motes", 60, 40, 360, 300, 22],
  ],
  hotspots: [
    {
      id: "hessel",
      name: "Dr Hessel",
      rect: [292, 266, 76, 190],
      walk: [230, 420],
      face: "r",
      kind: "talk",
      when: ["hessel_here", "!hessel_bears"],
      look: [nell("Dr Ulrike Hessel, with a pistol, an owl on her lapel and eyes only for the heart.")],
      use: [say("hessel", "Tap, Fräulein. Or my patience goes the way of Atlantis.")],
    },
    {
      id: "warden",
      name: "The Warden",
      rect: [225, 50, 195, 150],
      look: [
        nell("The eldest king. Atlas. One hand on the vault of the sea, the other cupped round a heart of light."),
        nell("He's been holding it since before there was a Plato to write it down. Half of him has turned to stone."),
      ],
      use: [nell("His lips don't move. The lever does the talking.")],
    },
    {
      id: "heart",
      name: "Glowing heart",
      rect: [288, 203, 60, 62],
      look: [nell("A heart of red-gold crystal, beating slow as a tide. Hessel can't take her eyes off it.")],
      use: [nell("Not mine to take. Not anyone's.")],
    },
    {
      id: "pillar",
      name: "Orichalcum pillar",
      rect: [85, 70, 92, 300],
      look: [nell("A pillar of orichalcum, engraved from floor to dome. The law of the ten kings."), nell("'They shall not take up arms against one another.' Somebody should tell Hessel.")],
      use: [nell("There's a lever at chest height. That's the key.")],
    },
    {
      id: "lever",
      name: "Lever",
      rect: [128, 232, 44, 44],
      walk: [190, 400],
      face: "l",
      look: [nell("A lever of orichalcum, worn smooth by hands far bigger than mine. A telegraph key for a king.")],
      use: [
        iff("warden_asked", [node("finale")], [
          nell("All right, Your Majesty. It's me. The one with the bad code."),
          morse("NELL"),
          listen("WHO WILL BEAR IT"),
          set("warden_asked"),
          nell("'Who will bear it.' The weight. Whoever takes the heart takes the sea."),
          say("hessel", "What does it say? Tell it I want the heart!"),
          node("finale"),
        ]),
      ],
    },
  ],
};

const algar: Scene = {
  id: "algar",
  bg: "bg_algar",
  nell: { yFar: 320, hFar: 160, yNear: 455, hNear: 210 },
  walk: [[230, 330], [330, 320], [430, 340], [440, 420], [330, 458], [200, 458], [200, 400]],
  entries: { start: [340, 420, "l"] },
  enter: [
    iff("!algar_seen", [
      set("algar_seen"),
      card("Algar do Carvão, Terceira.\nSunrise."),
      nell("The kings' tunnels run the length of the whole ridge. Of course they do."),
      say("teo", "(from far above) NELL! Saint Barbara be praised! You came out of a VOLCANO!"),
      nell("Teo! How did you know where I'd come out?"),
      say("teo", "Gil's parrot! This morning he starts tapping something new. Gil runs to the station, they read it: ALGAR. SUNRISE."),
      say("teo", "The thing in the wire wanted you home, senhora."),
    ]),
  ],
  fx: [
    ["glow", 240, 60, "glow_sun", 0],
    ["motes", 100, 60, 260, 320, 30],
  ],
  hotspots: [
    {
      id: "rope",
      name: "Rope",
      rect: [262, 20, 40, 320],
      walk: [300, 360],
      look: [nell("A rope, dangling all the way down from the circle of sky. Teo's whaling knots.")],
      use: [
        narr("Teo hauls, swearing in the name of every saint in the Azores, and Nell climbs out into the morning."),
        card("Horta.\nOne week later."),
        set("epilogue"),
        go("station", "start"),
      ],
    },
    {
      id: "pool",
      name: "Pool",
      rect: [60, 330, 170, 62],
      look: [nell("A still green pool at the bottom of a volcano. The quietest place I've ever been.")],
      use: [nell("I've had enough water for one lifetime.")],
    },
    {
      id: "ferns",
      name: "Ferns",
      rect: [330, 150, 100, 90],
      look: [nell("Ferns, moss, dripping water. After the dark down there, every green thing looks like a miracle.")],
      use: [nell("I'll leave them be.")],
    },
  ],
};

export const SCENES_CH4: Scene[] = [door, river, hall, pillar, algar];

export const DIALOGS_CH4: Dialog[] = [
  {
    id: "door_lock",
    nodes: {
      door_lock: [
        narr("The coin sits in the ring. It turns, stiffly, like a dial."),
        choices([
          { text: "Turn the horse to the shortest ray", then: [sfx("stone"), nell("It grinds and stops. Wrong ray.")], next: "door_lock" },
          { text: "Turn the horse straight up", then: [sfx("stone"), nell("Nothing. Up is the sea. Wrong way.")], next: "door_lock" },
          {
            text: "Turn the horse to the longest ray",
            then: [
              narr("Nell pushes the coin into the ring. The horse on its face lines up with the longest ray, and the whole sea floor shudders."),
              sfx("stone"),
              shake(1400),
              take("coin"),
              set("door_open"),
              nell("Open sesame. In Phoenician, probably."),
              say("hessel", "(over the telephone) Wunderbar. Go in, Fräulein. I am right behind you."),
              go("river", "start"),
            ],
          },
          { text: "Leave it for now", then: [] },
        ]),
      ],
    },
  },
  {
    id: "finale",
    nodes: {
      finale: [
        choices([
          {
            text: "Tap: I WILL",
            then: [
              morse("I WILL"),
              narr("The Warden's stone hand opens. The heart floats toward Nell, and her fingers go cold, and then grey."),
              card("Nell Tregarthen holds up the sea to this day.\n\nThat was one way to end it. Try another."),
              narr("...Nell blinks. Her hand is still on the lever. She hasn't sent it yet."),
            ],
            next: "finale",
          },
          {
            text: "Tap: NOBODY",
            then: [
              morse("NOBODY"),
              shake(1600),
              sfx("stone"),
              narr("A crack runs across the dome. The Warden's hand begins to open. Water pours through like a curtain, and the dark comes down."),
              card("The sea fell on the drowned city a second time, and nobody wrote it down.\n\nThat was one way to end it. Try another."),
              narr("...Nell blinks. Her hand is still on the lever. She hasn't sent it yet."),
            ],
            next: "finale",
          },
          {
            text: "Tap: SHE WILL",
            then: [
              morse("SHE WILL"),
              say("hessel", "What did you tell it?"),
              nell("That you'd like to hold the heart."),
              listen("COME BEARER"),
              say("hessel", "...Yes. I will."),
              narr("The Warden's hand opens. Hessel takes the heart in both hands, and the weight of the sea comes with it."),
              set("hessel_bears"),
              shake(1500),
              say("hessel", "It's... heavy. Fräulein, it's so heavy..."),
              nell("I know. It's a very old stone."),
              narr("Stone climbs Hessel's arms like ivy. Beside her, the old king sighs, and settles, and is dust."),
              narr("The dome holds. Just. Water spills from every crack."),
              nell("Time to go. Up, up, up."),
              go("algar", "start"),
            ],
          },
          { text: "Wait. Let me think.", then: [say("hessel", "Think quickly, Fräulein.")] },
        ]),
      ],
    },
  },
  {
    id: "epilogue",
    nodes: {
      epilogue_station: [
        narr("The siphon recorder twitches once more. Not English this time. German, slow, as if every letter weighed a ton."),
        listen("NOCH HALTEND"),
        nell("'Noch haltend.' Still holding."),
        clip("nordlicht"),
        set("the_end"),
        nell("Goodnight, Dr Hessel."),
        card("THE DROWNED MERIDIAN\n\nThe End"),
        end(),
      ],
    },
  },
];
