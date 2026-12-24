# The Drowned Meridian

> **Game / tech demo.** **Purpose:** Prove that a small adventure engine on a watch can run a whole point-and-click game from data: scenes, dialogue and puzzles written in TypeScript and compiled to a bytecode the watch plays. **Goal:** Be a complete adventure from title to ending, with 14 painted scenes to walk behind and through, conversations, item puzzles and saves, all played by tapping a round screen.

A point-and-click adventure for the Garmin fenix 9 Pro (round 466x466 touch screen). Azores, April 1937: a telegraphist-diver, a ghost signal in her dead grandfather's code, a stone horseman pointing west, and the thing that has been holding up the sea since Plato's day. Inspired by classic 1990s European point-and-click adventures and 1930s pulp exploration. Every clue rests on a real, half-forgotten source (see [STORY.md](STORY.md)).

<p align="center">
  <a href="media/harbour.mp4"><picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/harbour.png">
    <img src="media/harbour-preview.png" width="300" alt="Nell leaves the lamplit telegraph office and walks to the harbour.">
  </picture></a>
</p>

**[Walk from the office to the harbour (MP4)](media/harbour.mp4)** · Recorded in [monkeyjump](https://github.com/sbrown345/monkeyjump).

Paintings generated with Nano Banana (Gemini image generation); see [art/raw/MANIFEST.md](art/raw/MANIFEST.md). Sound effects are synthesised by `tools/audio.ts`.

## Play

| Input | Does |
| --- | --- |
| Tap the floor | Walk there |
| Tap a thing | Name, plus Look and Use/Talk buttons |
| Tap a door marker | Go through |
| START, or the satchel button | Satchel: tap an item, then Look, or Hold to use it on something (or on another item) |
| UP | Show everything you can interact with |
| DOWN | Grandad's scrapbook: the clippings you've found |
| Hold UP (MENU), BACK, or the ≡ button at the top | Pause: save, load, scrapbook, sound, quit to title, exit. Hold UP works anywhere in play, even mid-conversation (saving waits until the conversation ends); BACK also skips a line of speech or leaves a conversation |

Sound is off until you switch it on, on the title screen or in the pause menu. The game autosaves at every scene and after every action; Save game in the pause menu keeps a separate manual save, and Continue loads whichever is newer.

## Build

Needs Bun, the Connect IQ SDK with the fenix 9 Pro, and [monkeyjump](https://github.com/sbrown345/monkeyjump) (`mj`).

```sh
bun install
bun tools/build.ts                 # bake art/raw, compile game/ to gen/, synthesise audio
mj build .                         # debug build: bin/Dm.prg
mj build . --release               # release: bin/release/Dm.prg
bun tools/walkthrough.ts           # play the whole game in mj and check every puzzle flag
mj run . "wait 1s; tap 233 320; wait 2s; shot out/a.png"
```

`tools/walkthrough.ts` looks for monkeyjump in `../monkeyjump`; set `MJ` to its folder if yours is elsewhere. `bun tools/grid.ts bg_name` draws a coordinate grid over a background, for placing hotspots.

## How it's made

- `game/` is the whole game as TypeScript data: scenes, hotspots, items, dialogue trees and scripts (`game/dsl.ts`). `game/clips.ts` holds the scrapbook clippings.
- `tools/build.ts` compiles scripts to a small bytecode (`P`), conditions (`C`) and item rules (`L`) in `gen/source/GameData.mc`, bakes the paintings (magenta keyed, resized, Nell's walk sheet split into frames) and writes the audio. A missing painting gets a labelled stand-in, so logic can be tested before the art arrives.
- `source/Game.mc` runs the bytecode and owns the save; `source/View.mc` draws scenes, Nell, speech, the satchel, the scrapbook and the Morse minigame; `source/Fx.mc` adds lamp glow, water shimmer, dust, candles and the siphon recorder's ink line with additive blending.
- [ART.md](ART.md) is the brief the paintings were generated from; [art/raw/MANIFEST.md](art/raw/MANIFEST.md) records each prompt.

The web page has four tabs of the game's own in DevTools: every hotspot in the scene and what hides it, one frame taken apart into its layers, what opens what in the story, and the script as it runs. They give the puzzles away. Make the page with `mj web . out/drowned-meridian.html --build --debug`, then open DevTools.
