# Turbo Loop

An original kart racer that plays in the browser on phones and computers. Drift through the corners for mini-turbo
boosts, race seven CPU rivals and collect coins for extra speed. The cast is eight original animal action heroes, and you pick
who you drive: Haymaker the bobcat kickboxing champ, Major Moss the gorilla commando, Nova the cheetah getaway driver,
Sarge Dunkley the bulldog cop, Agent Fennec the fennec fox spy, Bristle the wild boar mercenary, Master Thistle the goat
kung-fu master and Dusty the bison gunslinger. Each has their own kart and one-liners. There's one course so far, **Knockout
Cove**, Haymaker's track: a seaside town dressed for his big fight night, with a canal, a hill town, a clifftop road past
the lighthouse, Champion's Cave, a glide down to the beach and a causeway home. Each hero gets a track of their own later.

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
| Hop and drift | hold DRIFT | R / ZR (any shoulder) | Space, Shift or C |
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
| `game.html` | rendering, camera, HUD, audio, music, input, racer select, CPU rivals and race flow |
| `test.js`, `stub*.js`, `design/` | tests, headless checks and design tools |
| `RESEARCH.md` | the dated log of every measurement and change |
