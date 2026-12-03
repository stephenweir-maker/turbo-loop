# Turbo Loop

An original kart racer that plays in the browser on phones and computers. Drift through the corners for mini-turbo
boosts, grab prize eggs for dinosaur items, collect coins for extra speed and race seven CPU rivals. The cast is eight
original cartoon dinosaur action heroes, and you pick who you drive: Jawbreaker the T-rex kickboxing champ, Major Ridge the
Stegosaurus commando, Clutch the Velociraptor getaway driver, Sarge Noggin the Pachycephalosaurus cop, Agent Talon the
Troodon spy, Bulwark the Ankylosaurus mercenary, Master Reed the Parasaurolophus kung-fu master and Tri-Horn Tex the
Triceratops gunslinger. Each has their own kart, signature item, moves and one-liners. There's one course so far,
**Knockout Cove**, Jawbreaker's prehistoric fight-night town: a stone-and-bone seaside town under a giant fossil arch, a
canal, a hill town, a clifftop road past the lighthouse, Champion's Cave, a glide down to the beach and a causeway home,
with a volcano on the horizon. Each hero gets a track of their own later.

**Play: https://stephenweir-maker.github.io/turbo-loop/**

## On a phone
- Turn the phone sideways.
- **iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the menu, then **Add to Home screen** (or **Install app**).
- The home-screen icon opens the game full screen.

## Controls

| | Touch | Gamepad | Keyboard |
|---|---|---|---|
| Steer | drag on the left side | left stick / d-pad | arrows or A / D |
| Accelerate | automatic | A | Up or W |
| Brake / reverse | BRAKE button | B | Down or S |
| Hop and drift | hold DRIFT | R / ZR | Space, Shift or C |
| Use item | ITEM (hold to keep a tar barrel or boulder behind you) | L / ZL | X |
| Pause | pause button | Start | Esc or P |

Start boost: hold accelerate (on a phone, hold DRIFT) just after "2" in the countdown.

## Status
The game is in development; see [ROADMAP.md](ROADMAP.md). Online races with friends are planned.
All characters, karts, the course, the music and the sounds are original. The game is inspired by classic kart
racers and isn't affiliated with any of them.

## For developers
Requires Node.js 18 or newer, and works on Windows, macOS and Linux.

| Command | What it does |
|---|---|
| `node tools/build.js` | builds `dist/index.html` from `game.html` and the modules |
| `node tools/check.js` | runs the build and every automated check; it must print `ALL CHECKS OK` before a release |
| `node tools/serve.js` | plays the build at http://localhost:8080 (add `#debug` or `#demo` to the URL) |
| `node tools/site.js` | builds the website copy in `docs/`, which GitHub Pages serves |

| File | Contents |
|---|---|
| `sim.js` | Handling and physics at a fixed 60 Hz, with no rendering. The `T` table holds every tuning value. |
| `world.js` | Gull Cove: terrain, road, walls, buildings, sea, cave and props |
| `racers.js` | the eight racers built from simple shapes, their one-liners, plus `swapModel` for custom GLB models (see RACERS.md) |
| `racingline.js` | the baked CPU racing line (`design/bakeline.js` regenerates it) |
| `coins.js` | coin pickups and speed |
| `items.js`, `itemart.js` | item rules decided by the race host (ITEMS.md), and the item models |
| `game.html` | rendering, camera, HUD, audio, music, input, racer select, CPU rivals and race flow |
| `test.js`, `stub*.js`, `design/` | tests, headless checks and design tools |
| `RESEARCH.md` | the dated log of every measurement and change |
