# Turbo Loop items (rules: round 50, 30 Nov 2026; dinosaur look and names: round 53, 1 Dec 2026)

Ten original dinosaur items, at least one per hero, in a cheesy 90s action-movie spirit, with **two item slots** (owner-approved briefs).
Family-friendly: no guns, bombs, fire explosions or blood; hits are cartoon spins with puffs, confetti, dust, shell bits and stars, and no
dinosaur is hurt on screen (the pterodactyl bops and flies off). All designs are original: no look-alikes of film, game or cartoon dinosaurs
or items, and the prize eggs are gold with red speckles in a nest (never white with green spots).

**Round 53 changed only the look, names, sounds, callouts and icons. Every rule, number, odds row, timing and CPU rule below is round 50's,
unchanged** (`test_items53.js` checks the tables and the logic source against `items_v1_pre_r53.js`, and the same seeded races give the same
results to the byte).

## Internal ids (not renamed)
The code keeps round 50's ids; names and art are mapped by id (`ITEMS.INFO[id].name`, `itemart.js`).

| id | Name (round 53) | Was (round 50) |
|---|---|---|
| `glove` | Ptero-Punch | Homing Glove |
| `title` | Meteor | Title Shot |
| `supply` | Nest Drop | Supply Drop |
| `nitro` / `nitro3` | Lava Nitro / Triple Lava Nitro | Nitro / Triple Nitro |
| `donut` | Tar Pit | Donut |
| `cloak` | Camo Scales | Spy Cloak |
| `charge` | Stampede | Full Charge |
| `gong` | Crest Call | Gong Blast |
| `tumble` | Boulder | Tumbleweed |
| `boxes` (state), `box` (art) | prize eggs | prize boxes |

State and event names are round 50's too: projectiles `glove` / `title` / `tumble`, traps `donut`, effects `gong` / `crate` / `slam`, events
`titleHover` / `titleHit` / `chargeHit` / `chargeEnd` / `cloakEnd`.

## Code
| File | What |
|---|---|
| `items.js` | All item logic. No three.js, no DOM, no `Math.random`. `ITEMS.create(track, n, { cpu, laps })` makes the race's item state; `ITEMS.step(state, karts, track, dt, rng, input)` decides every outcome each fixed 60 Hz tick (pickups, odds, roulette, uses, projectiles, traps, hits, shields, steals, blasts, CPU presses). `ITEMS.rng(seed)` is the seeded RNG the host passes in. `ITEMS.INFO[id]`: `name`, `hero`, `line` (callout), `warn` (warning for the target). Inlined at `/*ITEMS*/`. |
| `itemart.js` | `buildItemArt(THREE, canvasTex)`: every model built from plain triangle lists (spheres, cones, tubes, plates, domes) and merged into one vertex-coloured geometry (drawn as one InstancedMesh per item type); `camoMaterial(m)`: the leafy camouflage of Camo Scales, written into a material's shader; `drawItemIcon(ctx, id, size)`: the HUD icons. Inlined at `/*ITEMART*/`. |
| `game.html` | The race host for single player: calls `ITEMS.step` after the karts, rivals and coins each tick, then draws the state (pooled instanced meshes, no shadows), plays the sounds, shows callouts and the two slots, and turns ITEM / X / L / ZL into "button held". |
| `sim.js` | One hook: `bumpKarts` skips a camouflaged kart (`k.ghost`). |
| `design/r50_race.js`, `r50_field.js` | 8-kart 3-lap races with items (the game's loop in node): hits, Meteors, stuck karts, respawns, rival-in-view share. |
| `design/r53_studio.js`, `r53_shots.js`, `r53_sheet.py` | Item studio and staged in-game shots on the real engine (three.js r128, headless Chrome), and the image sheets. |
| `design/r53_sfx.js`, `r53_calls.js`, `r53_perf.js` | Sound loudness and peaks old against new; item draw calls per frame old against new on the same races; objects created per frame. |

All item state is plain objects: `boxes` (the prize eggs), `rows`, per-kart `ks[j]` (two `slots`, `held`, `inv`, `ghost`, `armor`, timers, CPU
memory), `proj` (Ptero-Punches, Meteors, Boulders), `traps` (Tar Pits), `fx` (Crest Call rings, Nest Drops, Meteor landings), `events` (this
tick only). Online play later: the host runs `ITEMS.step` and sends the state; clients only draw it and send "ITEM held".

## The items
| Item | Hero | Does | Looks like | Mostly for | Callout (top) |
|---|---|---|---|---|---|
| Ptero-Punch | Jawbreaker (T-rex kickboxer) | Flies (90 m/s) along the course to the racer just ahead, homes in over the last 30 m and spins them out. The target hears rising beeps and sees PTERO-PUNCH INCOMING! at the top. From 1st it flies on along the course. | A small teal cartoon pterodactyl with a long crest, wings flapping, two big red boxing gloves out in front. It bops, then flies off up and away, none the worse. | middle | Special delivery! |
| Meteor (rare) | Jawbreaker | Flies (125 m/s, 4.5 m up, over everyone) to whoever is 1st, hovers 0.8 s above them (red target ring on the road), then slams: flattens them and spins karts within 6 m. METEOR INCOMING! for everyone; METEOR ON YOU! for the target. | A glowing lumpy rock, hot at the nose, with a cartoon flame tail. It lands with a dust ring and stars and the slow-mo flash. | only racers 724-1711 m behind | METEOR INCOMING! |
| Nest Drop | Major Ridge (Stegosaurus commando) | An egg parachutes onto your kart; every empty slot gets a roll from the back-of-pack row (never another Nest Drop), 1.1 s roulette. | A pterodactyl (a dark shape overhead) lets go of a giant gold-and-red speckled egg on a little leaf-green and cream parachute; it cracks open over your kart (shell bits, confetti). | back | Egg-cellent! |
| Lava Nitro | Clutch (Velociraptor getaway driver) | One boost, 1.2 s at x1.25. | A carved stone canister of bubbling orange lava; orange-red boost flames and ember sparks; the empty canister is tossed back. | anyone, mostly middle/back | Hot stuff, coming through! |
| Triple Lava Nitro | Clutch | Three Lava Nitros, one per tap; one slot with 3 charges (x3 badge). | Three canisters. | back half | Hot stuff, coming through! |
| Tar Pit | Sarge Noggin (Pachycephalosaurus cop) | Dropped behind (1.9 m); whoever hits it skids into a spin. Held behind: blocks one Ptero-Punch or Boulder from behind. Lasts 90 s on the road (16 at most). | A glossy black tar puddle with a violet rim, slow bubbles and bones sticking out (about 2.4 m across). Held as a shield it is a small tar barrel trailing behind the kart. | front, middle | Sticky situation! |
| Camo Scales | Agent Talon (Troodon spy) | 4 s see-through: items, traps and bumps pass through. After 0.6 s steals an item from the nearest racer ahead who has one; nobody ahead has one: a Lava Nitro. | The kart and driver shimmer into a leafy green-and-fern camouflage pattern and go see-through; a few leaves swirl round them. | middle | Gone to ground. |
| Stampede | Bulwark (Ankylosaurus mercenary) | 6 s armour: x1.15 top speed, immune to items, hazards (waves, tram) and grass; karts it runs into spin out; breaks Tar Pits and projectiles it touches. | A glowing horned-skull battering ram over the kart's nose (horns out wide, so they show from behind), swept streaks, dust at the wheels, zigzag ground-shake lines. The slow-mo flash on a hit. | back | STAMPEDE! |
| Crest Call | Master Reed (Parasaurolophus kung-fu master) | Karts within 12 m spin out, items within 12 m burst (the Meteor included). The leader's defence. | A deep horn call (the crest is thought to have worked like a horn): three sound rings spread from the kart, the outer one to the 12 m reach. | front, middle | HOOOONK! |
| Boulder | Tri-Horn Tex (Triceratops gunslinger) | Rolled straight ahead at 85 m/s, bounces off walls and islands, until it hits a kart or 8 s pass (falls in the sea over the bay). Held behind: a shield like the Tar Pit. Its owner is safe from it for 1 s. | A round rolling stone with a fossil ammonite spiral on each side; a knock and a puff of dust at each bounce. | front, middle | Rock and roll! |

Other feedback: BLOCKED! (your held item stopped a hit), ITEM STOLEN! (a camouflaged racer took yours). A Meteor or Stampede hit that
involves you (or lands within 80 m / 40 m) plays the **slow-mo flash**: the camera punches in (FOV -11, eased back over ~0.4 s), a gold-white
colour flash, music ducked to 25 % for 0.5 s, engine ducked, a whoosh. **Visual and audio only: the sim keeps its steady 60 Hz.**

Callouts show at the top in the player's racer colour (warnings in red, the Meteor's line in orange for everyone). On an upright phone the
callout sits between the place and the pause button in a smaller size (round 53), so the longer lines wrap there instead of running over the place.

## Prize eggs
- Big gold eggs with red and amber speckles, each in a small twig nest standing on the road, about 1.5 m tall, gently rocking. They crack with
  shell bits and confetti when taken and pop back 1.0 s later. Only rows within 220 m of the player are drawn.
- 4 rows a lap, across the full road (an egg every ~3.0 m, 1.2 m in from each edge, none on the canal median):
  s 253 old-town street before the esses (first row 4.3 s after GO with a rocket start, 5.2 s without, from the back of the grid), s 803 canal before leaving town,
  s 1595 clifftop after the crest landing, s 2455 boardwalk 68 m after the glide touchdown. Straights before corners; no landing or drift entry.
  6 + 8 + 8 + 7 = 29 eggs.
- An egg breaks on touch (1.7 m along, 1.5 m sideways, 1.9 m up/down) and is back 1.0 s later; eggs never block or collide.
- One item per kart per row pass (touching two eggs still gives one). Both slots full: nothing, the egg still breaks.
- Roulette 1.1 s in the slot, then it stops by itself. It fills slot 1, or slot 2 if 1 is full. Using fires slot 1; slot 2 moves up.

## Odds (items.js `ODDS`, integer weights, each row sums to 100)
Row by metres behind the leader (the leader = 1st among racers still racing); within 6 m of a row edge, race position breaks the tie
(front half of the field takes the row nearer the front). Meteor only 724-1711 m back: MK8's leader-seeker band 5,500-13,000
distance units x 0.1316 m per unit (the mk8 expert skill's ratio method, k = 60 / 7.6; the skill marks the unit as speculative).

Player table:

| row | metres behind the leader | Tar Pit | Boulder | Crest Call | Ptero-Punch | Lava Nitro | Camo Scales | Triple Lava Nitro | Nest Drop | Stampede | Meteor |
|---|---|---|---|---|---|---|---|---|---|---|---|
| lead | 1st place | 36 | 28 | 22 | 4 | 10 | - | - | - | - | - |
| front | 0-25 | 30 | 18 | 16 | 16 | 12 | 6 | 2 | - | - | - |
| middle | 25-70 | 16 | 10 | 10 | 26 | 14 | 12 | 6 | 3 | 3 | - |
| back | 70-160 | 6 | 6 | 6 | 22 | 16 | 10 | 14 | 9 | 11 | - |
| far | 160-724 | - | 2 | 2 | 16 | 16 | 6 | 20 | 18 | 20 | - |
| title band | 724-1711 | - | - | - | 12 | 15 | 6 | 20 | 20 | 22 | 5 |
| catch-all | 1711+ | - | - | - | 10 | 15 | 5 | 22 | 22 | 26 | - |

CPU table (rows a little wider, a little less of the strongest items):

| row | metres behind the leader | Tar Pit | Boulder | Crest Call | Ptero-Punch | Lava Nitro | Camo Scales | Triple Lava Nitro | Nest Drop | Stampede | Meteor |
|---|---|---|---|---|---|---|---|---|---|---|---|
| lead | 1st place | 38 | 28 | 20 | 4 | 10 | - | - | - | - | - |
| front | 0-30 | 30 | 18 | 14 | 18 | 12 | 6 | 2 | - | - | - |
| middle | 30-90 | 18 | 12 | 10 | 26 | 14 | 10 | 5 | 2 | 3 | - |
| back | 90-200 | 8 | 8 | 6 | 24 | 18 | 8 | 11 | 8 | 9 | - |
| far | 200-724 | 2 | 4 | 2 | 20 | 18 | 6 | 18 | 14 | 16 | - |
| title band | 724-1711 | - | - | - | 16 | 18 | 6 | 20 | 16 | 20 | 4 |
| catch-all | 1711+ | - | - | - | 14 | 20 | 6 | 20 | 18 | 22 | - |

(The "title band" row keeps its code name from round 50: it is the only row that can give a Meteor.)

Rules on top of the weights (all in `rollFor`):
- **Early lock:** no Meteor, Stampede, Triple Lava Nitro or Nest Drop in the first 20 s ("strong" items).
- **One Meteor at a time** (flying or held anywhere).
- **Per-row strong cap:** at most 2 strong items from one egg row within 6 s.
- **Anti-sandbag:** weak items only (Tar Pit, Boulder, Lava Nitro) when the kart lost 12+ m/s in the last 0.6 s, is under 8 m/s, is
  reversing (or facing backwards along the course), or takes the same egg again within 20 s. A kart spinning, invincible, just off a
  wall (1 s) or in the first 6 s of the race is not counted as slowing or stopping (it did not sandbag).
- **Fallback:** if every weight is ruled out, a Tar Pit.

## Hits
- Stopped ~1.5 s (90 frames) with three spins (speed to x0.15, at most 8 m/s, then no gas), then 1.5 s invincible with the kart flashing; 3 coins
  drop (`coinLose`); a drift or boost is cancelled. Invincible karts are also safe from waves and the tram.
- A kart that is down (spinning or flashing) breaks a Ptero-Punch or Boulder harmlessly and rolls over a Tar Pit.
- Camo Scales: everything passes through. Stampede: breaks anything it touches.
- A held Tar Pit (the barrel) or Boulder blocks one Ptero-Punch or Boulder arriving from behind (it is used up). Tar Pits on the road are not blocked.
- Ptero-Punches and Boulders burst on Tar Pits and on each other (the pterodactyl flies off, the boulder crumbles to dust); the Meteor flies over everything.

## Controls
- **Touch:** ITEM button, 74 px, right 150 px / bottom 120 px: above BRAKE (14 px gap) and up-left of DRIFT (27 px clear of its circle), for
  the right thumb. It shows the icon of what it will fire and turns gold when ready. Tap = use (Tar Pit drops behind; Ptero-Punch, Boulder and
  Meteor fly ahead). Hold = trail a tar barrel or Boulder behind as a shield; release = drop / fire. A tap shorter than a frame still counts.
- **Gamepad:** L / ZL (LB / LT). These no longer drift (R / ZR drift, as MK8).
- **Keyboard:** X.
- **HUD:** top-left under the place: slot 1 (58 px, fires next) and slot 2 (40 px). Roulette icons cycle at 14 a second with a tick; a
  ready chime and a pop; Triple Lava Nitro shows x3/x2; the slot glows while you hold a shield.
- **Icons** (`drawItemIcon`): a teal pterodactyl with a red boxing glove; a rock with a flame tail; a speckled egg under a parachute; a stone
  canister of lava (three for the triple); a black puddle with a bone; a leafy camouflage bush with two eyes; a horned skull over dust; a
  long-crested head calling out sound rings; a stone with an ammonite spiral.

## CPU rules (items.js `cpuButton`, same presses a player makes, each CPU with a 0.25-0.6 s reaction delay)
- Lava Nitro / Triple Lava Nitro: on a straight (no curvature above 1/180 m for 90 m), not boosting, not drifting or jumping, over 35 m/s, 0.9 s apart.
- Tar Pit / Boulder: held behind while a kart is within 14 m behind (4 m sideways); let go once nobody has been there for 1.5 s.
  Otherwise dropped after 0.8-2.6 s; a Boulder waits up to 2.5 s more for someone ahead in line (45 m, 3 m sideways).
- Ptero-Punch: fired when the racer just ahead is 15-80 m ahead. Held 10 s: fired at a target up to 200 m (it can still catch it). From 1st: fired after 12 s.
- Crest Call: when a Ptero-Punch is coming (30 m), a Meteor is coming for it (40 m or hovering), a Boulder is within 15 m and heading at it, or 2+ karts
  are within 12 m. Held 10 s: 1 kart within 12 m is enough.
- Meteor, Stampede, Nest Drop, Camo Scales: used soon after getting them (after the reaction delay).
- In `#demo` the player's kart uses the CPU rules too.

## Sounds (game.html `SFX.item` etc., made in code; round 53)
Ptero-Punch: a pterodactyl screech (two rough voices sweeping up and falling) and two wing whooshes. Meteor: a long falling whistle over a
low rumble; the landing is the deep thud (`SFX.slam`, unchanged). Nest Drop: a squawk overhead and the parachute's flutter, then an eggshell
crack when it opens (`SFX.crack`). Lava Nitro: the boost whoosh over quick rising lava bloops. Tar Pit: a wet squelch and a glorp. Camo Scales:
a leaf rustle and a soft falling shimmer. Stampede: a thundering rumble with galloping hoofbeats. Crest Call: a deep two-note horn honk (Bb2 up
to F3, the music's key). Boulder: a knock as it sets off and a lumpy rolling rumble; a knock at each bounce (`SFX.knock2`). Prize egg: an eggshell
crack, then the two-note ping. Unchanged: roulette tick, ready chime, hit crunch with star twinkles, block clank, pop, rising warning beeps, the
slow-mo whoosh, steal.

Levels (round 53, `design/r53_sfx.js`: the game's sound code in headless Chrome, master gain 0.55, one sound per render; peak = sample peak,
LUFS-M = loudest 400 ms window by ffmpeg ebur128):

| sound | round 50 peak / LUFS-M | round 53 peak / LUFS-M |
|---|---|---|
| Ptero-Punch (was Homing Glove) | 0.172 / -37.5 | 0.040 / -37.5 |
| Meteor thrown (was Title Shot) | 0.349 / -28.8 | 0.203 / -27.9 |
| Nest Drop (was Supply Drop) | 0.132 / -35.2 | 0.086 / -36.0 |
| Lava Nitro (was Nitro) | 0.139 / -36.9 | 0.104 / -36.9 |
| Tar Pit (was Donut) | 0.118 / -35.7 | 0.114 / -38.3 |
| Camo Scales (was Spy Cloak) | 0.099 / -35.2 | 0.087 / -36.0 |
| Stampede (was Full Charge) | 0.162 / -33.9 | 0.131 / -33.3 |
| Crest Call (was Gong Blast) | 0.514 / -21.0 | 0.255 / -21.8 |
| Boulder (was Tumbleweed) | 0.148 / -36.7 | 0.120 / -38.1 |
| prize egg (was box) | 0.070 / -40.0 | 0.067 / -40.6 |
| Boulder knock on a bounce | 0.027 / -56.6 | 0.040 / -52.4 |
| Nest Drop egg crack (new) | - | 0.128 / -44.0 |

## Measured (round 50; unchanged by round 53: the same seeds give byte-identical results)
- 8-kart 3-lap races (`design/r50_field.js 20`, same 20 seeds with items off / on; the player uses items with the CPU rules):
  hits per racer per race 2.36 (fast player) / 2.63 (CPU-pace player); Meteors 0.05 per race (1 in 40 races; max 1); 0 stuck karts,
  0 respawns, every racer finishes.
- Rival in view (a rival 4-70 m ahead, round 45's measure): fast player (planner bot pace) **12.2 % -> 30.0 %** (by lap 36/0/0 -> 55/22/11 %;
  longest stretch alone 106 s -> 68 s; wins 20/20 -> 16/20). CPU-pace player 69.2 % -> 61.2 %.
- Draw calls: one per item type in use (instanced, no shadows), 12 types possible in both rounds. On the same 40 races
  (`design/r53_calls.js`): round 50 mean 2.53 / 2.39 (fast / CPU-pace player), 99th percentile 6, max 8; round 53 mean 2.43 / 2.33, 99th
  percentile 6, max 8 / 7. The world alone is 144-287 per view at the egg rows (mean 199), plus ~78 for your racer and 7-8 per rival in view.
  Nothing is created or freed per frame by the item code.
- Triangles per model (round 53): prize egg in its nest 845 (a row of up to nine drawn at a time), pterodactyl body 1,508 + 128 per wing,
  Meteor 482, Tar Pit 669, tar barrel 730, Boulder 984, Nest Drop 1,045, canister 352, ring 480, Stampede skull 1,144, leaf 68.
