# Art brief

The game runs on a round 466x466 AMOLED watch (Garmin fenix 9 Pro). Every scene is one square painting shown whole. Read STORY.md first for who and what.

## Style (prefix every image prompt with this)

> Hand-painted 2D adventure-game background in the tradition of 1990s European point-and-click games (Broken Sword, Monkey Island 3) crossed with 1930s travel posters and Indiana Jones matte paintings. Rich gouache texture, confident brush strokes, clean readable shapes, warm-cool contrast (amber lamplight against teal and indigo shadow), strong silhouettes, cinematic lighting. Set in the Azores, April 1937. No text, no letters, no watermark, no UI, no border.

For characters and props, replace "background" with "character sprite" or "game item icon" and add: *full figure, crisp clean edge, transparent background, no ground shadow, no frame.*

## Composition rules (backgrounds)

- Square 1:1. The watch shows a **circle** inscribed in the square: the corners are cut off. Keep everything that matters inside the central circle (about 85% of the width). Corners can fade into shadow, sky or sea.
- Leave the **lower third** as walkable floor (a quay, a wooden floor, a cave ledge) where the character walks, seen from a slight high angle so a figure about a third of the frame tall stands on it.
- Leave the **top 15%** fairly quiet (sky, ceiling, shadow): speech text appears there.
- Interactive objects (listed per scene) must be clearly readable as separate things, not lost in texture.
- Do **not** paint the main characters into backgrounds. They are separate sprites.

## Output

- Save every file as PNG into `art/raw/` with the exact names below. Transparent files need a real alpha channel (not a checkerboard, not white). If a transparent render isn't possible, use a flat pure magenta (#FF00FF) background instead, with no magenta in the subject, and say which files.
- Backgrounds at least 1024x1024. Sprites and portraits at least 512 px on the long side. Icons 256x256 or larger.
- Write `art/raw/MANIFEST.md`: one line per file, with the prompt used and whether it has alpha.

## Pilot set (Chapter 1 + shared)

### Backgrounds

| File | Scene | Must contain (interactive objects) |
| --- | --- | --- |
| `bg_title.png` | Title painting | Night sea under a huge moon; far below the surface, the faint glowing rings of a sunken city and a colossal stone figure bracing a dome; a tiny whaleboat with a lantern on the surface; a telegraph cable snaking down through the water. Leave the upper-middle clear for a title logo. |
| `bg_station.png` | Instrument room, Horta cable station, night | A brass siphon recorder on a long desk spooling paper tape (centre-left); a telegraph key and sounder on the desk (centre); a big wall chart of the North Atlantic with cable lines (back wall); a wooden desk with a drawer (right) with an empty chair; green-shaded lamps; a tall window showing the harbour lights at night; a door (left). Warm lamplight, dark corners. |
| `bg_harbour.png` | Horta harbour quay, dusk | A long sea wall covered with sailors' painted murals (left and centre, one blank whitewashed patch at eye level); a wooden whaleboat moored at the steps (right); a 1930s flying boat moored out in the bay; a white steam research ship anchored further out; the volcano Pico across the water under a pink-orange sky; a bollard and coiled rope in the foreground; the café's lit doorway at far left. |
| `bg_cafe.png` | Café interior, lamplit | A bar counter (centre) with bottles; a parrot's perch (empty, right of centre) and a framed scrimshaw whale tooth on a shelf behind the bar; a shelf of paint tins and brushes (left); fishing nets, harpoons and old photos on the walls; a window with dusk outside; small tables in the foreground. |
| `bg_sacristy.png` | Sacristy of an Azorean church, candlelight | A carved wooden vestment chest (centre); a lectern with an open old book; candles; a stained-glass window with a horse motif; a heavy door held open by a **stone hand** used as a doorstop (left, small but clear); whitewashed walls with black basalt trim. |
| `bg_map.png` | Travel map | A 1930s nautical chart of the North Atlantic on old paper: Cornwall top right, the Azores in the middle, the open ocean to the north-west with a faint dashed cable line. Hand-inked coastlines, compass rose, sea serpent doodle. No readable words (decorative squiggles instead of labels). |

### Characters (transparent)

| File | What |
| --- | --- |
| `nell_sheet.png` | Sprite sheet of Nell Tregarthen (29, Cornish telegraphist-diver; copper bob under a dark flat cap, cream cable-knit fisherman's jumper, open dark oilskin coat, rolled navy trousers, black sea boots, brass fob on a cord). One horizontal row of 8 full-body frames, same size and scale, all facing RIGHT in side view: frame 1 standing idle; frames 2-7 a smooth walk cycle; frame 8 reaching out with one hand (interacting). Even spacing, feet on one baseline. |
| `nell_front.png` | Nell standing, facing the viewer, full body, same design. |
| `nell_back.png` | Nell standing, seen from behind, full body, same design. |
| `kessler_sleep.png` | Herr Kessler (50s, pomaded hair, round glasses, sleeve garters, waistcoat) asleep slumped in a wooden office chair, seen side-on facing left. |
| `teo.png` | Teo Brum (44, burly Azorean whaler, big moustache, knitted cap with a prayer card tucked in it, rolled sleeves, rope belt) standing, three-quarter view facing left, holding a paintbrush. |
| `gil.png` | Old Gil (70s, white beard, apron over a striped shirt, one gold earring) behind-the-bar pose, waist up, facing left. |
| `marconi_0.png`, `marconi_1.png` | Marconi, an African grey parrot on a short perch: frame 0 beak raised, frame 1 beak tapping down on the perch. Same size and position. |
| `anselmo.png` | Padre Anselmo (74, thin, white hair, black cassock, spectacles, kind worried face) standing, facing left, hands clasped. |

### Portraits (transparent, head and shoulders, for dialogue)

`p_nell.png`, `p_teo.png`, `p_gil.png`, `p_kessler.png`, `p_anselmo.png`, `p_hessel.png` (Dr Ulrike Hessel: 40s, severe blonde hair in a low knot, dark 1930s field jacket, cold grey eyes, a small silver owl pin), `p_marconi.png`. Each a painted bust, facing three-quarters, in the same painterly style, on transparent background.

### Icons (transparent, a single object each, readable at 48 px)

`i_scrapbook` (battered leather scrapbook with clippings sticking out), `i_tape` (curl of paper telegraph tape with a wavy ink line), `i_decoded` (the same tape with pencilled letters), `i_telegram` (a 1930s telegram form), `i_paint` (a tin of blue paint), `i_brush` (a paintbrush), `i_coin` (a bronze-green ancient coin with a hole and a horse), `i_page` (an old parchment page), `i_hand` (a weathered stone hand, fingers pointing), `i_key` (small brass desk key).

## Batch 2 (packed sheets, Chapter 1 depth maps, the Corvo cliff)

Quota is scarce: pack subjects. Sheets are on flat #FF00FF magenta with clear gaps, no letters anywhere.

| File | What |
| --- | --- |
| `sheet_icons.png` | 4 x 4 grid of item icons, one object centred per cell, readable at 48 px. Row 1: battered leather scrapbook with clippings sticking out; curl of paper telegraph tape with a wavy ink line; the same tape with pencilled marks; a 1930s telegram form. Row 2: tin of cobalt-blue paint; ancient bronze-green coin with a hole near the rim and a horse on its face; small brass desk key on a ring; brass telegraph-key fob on a cord. Row 3: weathered grey stone hand, index finger pointing; stick of charcoal; sheet of paper with a charcoal rubbing of a ten-rayed star around a ring; coil of tarred whaling line with a small iron hook. Row 4: deck of worn playing cards; folded nautical chart with a pencilled line; brass diving-helmet; glowing red-gold heart-shaped crystal. |
| `sheet_portraits.png` | 4 x 2 grid of head-and-shoulders portraits, three-quarter view, same light and scale. Row 1: Nell (copper bob, dark flat cap, cream cable-knit jumper, as in nell_sheet.png); Teo Brum (burly Azorean whaler, big black moustache, knitted cap with a prayer card in it); Old Gil (as in gil.png); Herr Kessler (as in kessler_sleep.png, awake, nervous). Row 2: Padre Anselmo (as in anselmo.png); Dr Ulrike Hessel (40s, severe blonde hair in a low knot, dark field jacket, cold grey eyes, silver owl pin); Marconi the African grey parrot; the Warden (colossal ancient king, half turned to red and black stone, glowing gold eyes, coral crown). |
| `teo.png` | Teo full body, standing, three-quarter view facing left, rolled sleeves, rope belt, sea boots, a paintbrush in one hand. |
| `marconi_sheet.png` | Two frames side by side, identical size and position: Marconi on a short wooden T-perch, beak raised; then beak tapping down. |
| `mural.png` | Opaque, landscape 3:2, no magenta: a naive colourful harbour-wall mural on rough whitewash: a whaleboat with a small Saint Barbara holding her tower above it, waves, a whale tail. No letters. |
| `bg_ledge.png` | Corvo's north-west clifftop at sunset, grass and wildflowers, the Atlantic far below. CENTRE-LEFT (about 30-48% across, 35-65% down): an empty plinth of black basalt, square, chest high, with hoof-shaped sockets on top. Sun low over the sea at the RIGHT (about 75% across, 40% down). Far LEFT: a small stone windmill. A goat grazing at the right edge. Lower third: grassy walkable clifftop. Upper 15%: sky. |
| `depth_station.png`, `depth_harbour.png`, `depth_cafe.png`, `depth_sacristy.png` | A depth map of the existing background of the same name (bg_station.png etc.), made FROM that image as input, never redrawn: identical framing, every edge in the same place, same size. Grayscale only: near = white, far = black, smooth gradients on floors and walls, crisp edges where an object stands in front of what's behind it (chair, desk, bar counter, lectern, bollard, harbour wall). If your tool can't take an input image, skip these and say so. |

## Batch 3 (the other backgrounds, Hessel, Nell's diving suit)

| File | What |
| --- | --- |
| `bg_caldeirao.png` | Corvo's crater (Caldeirão) at dawn, seen from its rim path: a wide crater with a lake holding about ten small green islets, mist on the water. LOWER-LEFT foreground: a stone shepherd's hut with a cold fire pit beside it. On the far side of the lake at the upper-left of centre, one islet with a dark cave mouth at the waterline. A line of flat stepping stones leads across the water toward it from the lower right. Lower third: the grassy rim path. |
| `bg_tube.png` | Inside a lava tube: black glassy rock walls, a natural stone tunnel lit by a lantern. CENTRE: steps cut into the rock, each riser knee-high to a man (made for giants). LEFT: a single colossal thigh bone the size of an oar lying along the wall. RIGHT wall: a square bronze relief plate, green with age, showing a ten-rayed star around a ring. Bands of red, white and black stone in the walls. Lower third: flat tunnel floor. |
| `bg_hold.png` | The hold of a 1930s steel research ship at night: riveted walls, a single caged bulb. CENTRE: wooden crates stencilled with no letters, stacked low. Upper LEFT high on the wall: a round ventilator grille. RIGHT: a steel door with a small barred window, warm light and a guard's shoulder visible beyond it. A ladder up to a closed hatch at the back. Lower third: steel deck. |
| `bg_cabin.png` | A scientist's cabin aboard a 1930s research ship, lamplit: a desk (centre) with an open old leather-bound book and an owl-headed clay vase; a pin-board (upper right) with newspaper clippings and a chart; a small black basalt idol on a shelf (left); a steel locker with a four-dial combination lock (right); a porthole showing night sea; a door (left). Lower third: carpeted floor. |
| `bg_door.png` | The deep seabed, black water lit by two cones of light from above. CENTRE: a colossal bronze door three storeys high set into a dark seamount, a ten-rayed star around a ring at its centre. An old iron grapnel hooked in the door's big ring (lower centre-right), and a thick telegraph cable lying draped across the door and down into a crack. Upper RIGHT: the steel sphere of a bathysphere hanging on its cable, two lamps and a porthole. Lower third: pale sediment floor. Fish, marine snow. |
| `bg_river.png` | A vast air-filled cavern under the sea: a black underground river crossing the scene left to right, glowing blue fungus, two springs on the near bank (LEFT one steaming hot with orange mineral stains, RIGHT one clear and cold), a slim boat of reeds covered in gold leaf drifting mid-river (centre), carved red, white and black stone banks, a great arch on the far bank. Lower third: near bank. |
| `bg_hall.png` | The Hall of the Ten Kings: a vast chamber of red, white and black stone, an ivory ceiling carved with elephants. Ten colossal stone thrones in a curve, nine holding giant skeletons twelve feet tall slumped in dust that was once azure robes; the TENTH throne (centre-right) empty, its armrest carved as an open palm. At the back CENTRE: a towering door for giants. Lower third: polished floor. |
| `bg_pillar.png` | The heart of the drowned city: a domed chamber. LEFT of centre: a tall pillar of glowing red-gold orichalcum covered in engraved writing-like marks (no real letters), with a small key-like lever at chest height. RIGHT: a colossal half-stone king (the Warden), kneeling, one hand braced against the dome above him, the other cupped before his chest holding a glowing heart-shaped crystal. Gold eyes. Water seeping from cracks in the dome. Lower third: floor. |
| `bg_algar.png` | Looking up from inside a volcanic chimney (Algar do Carvão on Terceira): mossy green walls rising to a circle of sunrise sky, ferns, dripping water, a pool at the bottom. A rope hangs down from the opening. Lower third: rocky ledge. |
| `hessel.png` | Dr Ulrike Hessel full body (as in her portrait), standing three-quarter view facing left, a pistol held low, long dark coat over field clothes, owl pin. Magenta background. |
| `nell_dive_sheet.png` | Same layout as nell_sheet.png (8 frames, facing right, one baseline: idle, 6 walk frames, reach): Nell in a 1930s canvas hard-hat diving suit with brass helmet and lead boots. Magenta background. |
| `hand_plinth.png` | The weathered stone hand from the icons, upright on a stone wrist stump, index finger pointing right, small (magenta background). |

## Batch 4

Depth maps (as in batch 2) for every background from batches 2 and 3: `depth_ledge`, `depth_caldeirao`, `depth_tube`, `depth_hold`, `depth_cabin`, `depth_door`, `depth_river`, `depth_hall`, `depth_pillar`, `depth_algar`.

## Batch 5 (state changes, from the full-game playtest)

Each is drawn to sit exactly on its existing background (pass that background as the input image and keep its framing), so the game can swap it in when a puzzle is solved. Opaque, same 1024x1024 framing as the background, no letters.

| File | From | Change |
| --- | --- | --- |
| `bg_hold_moved.png` | bg_hold.png | Two crates now stacked one on the other directly under the round ventilator (upper left), the grille hanging open by one screw. |
| `bg_river_tied.png` | bg_river.png | The gold reed boat pulled in against the near bank, a tarred rope from its prow to an iron hook in the stone. |
| `bg_hall_open.png` | bg_hall.png | The stone hand set into the empty throne's palm armrest, and the giants' door at the back standing open on a red-gold glow. |
| `bg_pillar_after.png` | bg_pillar.png | The Warden crumbled to a heap of dust and stone; in his place Hessel, half turned to grey stone, holding the glowing heart in both hands, water spilling from the dome's cracks. |
| `hessel_aim.png` | hessel.png | Hessel aiming her pistol at the viewer's left, three-quarter view, same design, magenta background. |
| `teo_nobrush.png` | teo.png | Teo exactly as in teo.png but empty-handed, thumbs hooked in his rope belt, magenta background. |

Then depth maps for `bg_hall`, `bg_pillar`, `bg_algar` (as in batch 4).

Batch 5 status: complete (depth_algar landed 2026-12-17).
