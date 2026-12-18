# TheDrownedMeridian

A Garmin Connect IQ watch app, built and checked with mj (monkeyjump), a headless watch simulator. Before changing it, read the monkeyjump skill: `skills/monkeyjump/SKILL.md` in the folder `mj version` prints.

- Debug build: `mj build .`. Release build: `mj build . --release` (uses `release.jungle`, writes `bin/release/TheDrownedMeridian.prg`).
- Run and look: `mj run . "wait 1s; press enter; wait 500ms; shot out/after.png; expect view.mPresses == 1"`.
- Time it: `mj perf bin/release/TheDrownedMeridian.prg "wait 1s; press enter; wait 1s" --budget 33.3`. Keep a gain with `mj perf-suite perf.json --write`.
- Diagnostics (`println`, counters) go inside `if (DIAGNOSTICS)`, which the release build compiles out.
