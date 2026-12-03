# Reference study: Mario Kart 8 Deluxe handling, for "Turbo Loop" (our kart prototype)   27 Nov 2026

## Sources
| id | source | used for | weight |
|---|---|---|---|
| A | YouTube GqzCKAZ2apQ "Mario Kart Stadium - MK8 Deluxe [4K 60FPS]" (0CommentaryGaming), 1920x1080@60, 150cc race | camera framing, drift entry/hold/exit frame by frame (t=40-48 s, 76-79 s) | high (native 60 fps, no overlay) |
| B | Super Mario Wiki, "Mario Kart 8 Deluxe in-game statistics" (datamined params) | mini-turbo thresholds/durations/speeds, steering + drift yaw per frame | high (game data) |
| C | Nintendo Life / Kotaku / speedrun.com / GameFAQs guides | inputs: hop to start, hold to keep, tight vs wide, soft drift, outward drift | medium |

## Capture notes
Frames grabbed from the YouTube <video> into a canvas grid in Chrome, 1/60 s and 2/60 s steps. No audio captured (audio is my own procedural design). Compression smears sparks; angles read to about +-5 deg.

## Measurements (A = footage, B = data)
| metric | reference | our build target |
|---|---|---|
| Kart+driver on screen (driving straight) | ~13-15 % of width, 55-82 % of height (n=4, A) | same framing |
| Horizon height | ~25-30 % from top (n=4, A) | ~28 % |
| Camera | ~5.5-6 m behind, ~2.5-3 m up, pitch ~13 deg down, vFOV ~50-55 (derived from kart size, A) | dist 5.4, height 2.3, vFOV 55 |
| Hop | kart lifts ~2-3 % H for ~7-9 frames (0.12-0.15 s) (A, 44.50-44.65 s) | 0.14 s airtime, 0.28 m |
| Drift entry: body angle | starts rotating on the hop frame; ~15 deg at +0.10 s, ~25 deg at +0.20 s, ~33-38 deg by +0.4-0.6 s, no overshoot (A, n=2 drifts) | critically damped spring, w=14, target 34 deg |
| Drift hold: body angle vs camera | 30-38 deg (n=2) ; kart stays near screen centre, slightly to the outside | target beta 34 deg (tight 40, wide 24) |
| Drift exit | release -> kart rotates back to straight in ~0.2 s (12 frames), boost flame immediately (A, 46.6-46.8 s) | spring back w=16 |
| Drift length on a typical corner | 1.6-2.3 s (A) | track corners sized for 1.5-3 s |
| Steering yaw, normal | 0.011 rad/frame mid stat = 0.66 rad/s (B) | 0.66 rad/s at speed (more at low speed) |
| Drift yaw | 0.019 rad/frame mid = 1.14 rad/s tight (B) | tight 1.14, neutral 0.78, wide 0.42 rad/s |
| Mini-turbo charge | +5 units/frame tight, +2 loose; thresholds 250 / 660 / 1100 (default) (B) | identical, 60 Hz sim |
| Time to blue / orange / purple | tight 0.83 / 2.2 / 3.7 s (B); footage: orange ~1.6 s into a tight drift (A, higher MT kart) | identical to B |
| Boost length | 30 / 90 / 150 frames = 0.5 / 1.5 / 2.5 s, speed x1.10 (B) | identical, plus FOV kick |
| Spark colours | blue -> orange -> purple/pink, flash + chime on each tier (A, C) | same tier colours, own sounds |
| Offroad | dirt brake 0.5 of speed (B, OF table) | grass caps speed at 55 %; boost ignores it |

## Feel-critical differences to watch (ranked)
1. Drift entry: angle must arrive on the hop, in ~0.2 s, and the path must swing out first then curve (outward drift).
2. Tight vs wide control during the drift (stick in = tighter + faster charge, stick out = wider + slow charge).
3. Exit snap + boost felt immediately (FOV kick, flame, whoosh).
4. Camera: low, close, kart near centre, camera swings with the travel line, not the body.
5. Speed cues: road tiles, posts, barriers close to the road.

## Open questions for the owner
- Phone controls: auto-accelerate on touch (MK8 has an auto-accelerate assist). Changeable if you want a gas button.

## Build vs reference (after 10 test-adjust loops, 27 Nov 2026)
Automated handling tests: `node test.js` -> 29/29 pass (entry, hold, tight/wide, charge times, exit, boost lengths, track lint, 3 bot laps with zero wall hits).

| metric | reference | Turbo Loop |
|---|---|---|
| Body angle 0.1 s after hop (share of hold angle) | ~0.43 | 0.44 |
| Body angle 0.2 s after hop | ~0.71 | 0.76 |
| Exit back to straight | ~0.20 s | 0.23 s |
| Drift path yaw tight / neutral / wide | 1.14 / - / - rad/s (data) | 1.14 / 0.78 / 0.42 |
| Blue / orange / purple from landing (tight) | 0.83 / 2.2 / 3.7 s | 0.82 / 2.18 / 3.65 s |
| Orange boost length | 1.5 s | 1.52 s |
| Kart on screen, straight (top-bottom of frame) | 53-87 % | 56-89 % |
| Apparent kart angle holding a drift (chase cam) | ~35-40 deg | ~38-42 deg |
| Kart offset in a drift | near centre, slightly outside | ~5-8 % to the outside |
Note: the footage angles are what the camera shows. True slip in our sim is 26 deg (tight 31, wide 19); the chase-cam perspective makes it read as ~35-40.
Side-by-side sheet: research/compare_drift.png

## Self-score (my judgement, 10 = indistinguishable from MK8 feel)
| area | score | why not higher |
|---|---|---|
| Drift entry (hop, swing-out, angle timing) | 9.5 | |
| Drift control (tight / wide) | 9 | soft-drift stick trick not modelled |
| Mini-turbo tiers, sparks, boost | 9 | |
| Drift exit snap | 9 | |
| Camera framing | 9 | slight extra outside offset in tight drifts |
| Normal steering + acceleration | 8.5 | stats are one mid kart only |
| Speed feel | 8 | flat track, no elevation/jumps |
| Walls / offroad | 8 | simple bounce |
| Controls (keys, pad, touch) | 8.5 | touch not tested on a real phone by me |
| Sound + effects | 8 | procedural engine is simpler than MK8 |
| Handling overall (what was asked) | ~9 | needs the owner's hands to confirm |

# Round 2 (27 Nov 2026, afternoon): more footage, frame-strip recorder, stadium course

## New sources
| id | source | used for |
|---|---|---|
| A | GqzCKAZ2apQ (race, Mario Kart Stadium, 1080p60) | entry 44.50 s and 77.52 s, exit 46.6 s |
| C | XSsSUWufhpk (other player, Mushroom Cup as Mario, 1080p60) | entry 64.55 s |
| D | tt2M1HsL9O0 (150cc time trial, 1:42.4) | lap-time reference (~34 s/lap with mushrooms); drift frames rejected (anti-gravity, ghost overlay) |

## Drift entry, apparent kart angle as a share of the hold angle (1/60 s and 2/60 s frame grids)
| sample | +0.10 s after hop | +0.20 s | +0.33 s |
|---|---|---|---|
| A, drift 1 | ~0.45 | ~0.73 | ~0.95 |
| A, drift 2 | ~0.55 | ~0.78 | ~0.95 |
| C | ~0.68 | ~0.92 | ~1.0 |
| median | 0.55 | 0.78 | 0.95 |
| Turbo Loop before | 0.44 | 0.76 | ~0.97 |
| Turbo Loop now | 0.55 | 0.80 | 0.93 |
Finding: the reference curve is a simple exponential (fast start, gentle finish), not a spring. Changed the entry to a first-order lag, tau 0.125 s, which fits all three points.

Other findings applied:
- Kart sits near screen centre while drifting (A slightly outside, C slightly inside): camera lead set to cancel its own lag (net ~0).
- Hold angle on screen ~35-40 deg: true slip raised to 28 deg (tight 33, wide 20).
- Reaching a spark tier is a big starburst at the rear wheels for 3-4 frames (A, 78.80 s): added.
- Hop landing throws dust puffs (A, 77.52 s): added.
- Exit: straight in ~0.2 s, with a small swing past straight: exit spring now slightly under-damped (2 deg catch, 0.18 s to under 3 deg).
- Boost camera: kept the pull-back small (FOV +5 deg, +0.35 m).

Comparison sheets: research/compare_entry.png, research/compare_exit.png (made with the in-game frame-strip recorder: keys 7 entry, 6 exit, 5 whole drift).

## Stage
An original course built to the recipe of Mario Kart 8's first-cup tracks (not a copy of any Nintendo course or branding):
dusk stadium bowl with crowds and flood lights, long home straight past the stands with a dash panel, big right sweeper,
left-right S, straight with a kicker ramp (tap drift at the lip = trick, boost on landing), 180 deg hairpin, two dash panels,
long left sweeper over a 5.5 m hill, two rights and home. 18 m road (about 12 kart widths), ~1.0 km lap,
32 s autopilot lap (reference first-cup laps ~32-38 s at 150cc).

Automated tests now: 42/42 (adds ramp jumps landing on the road, dash panels, trick boost, keyboard-style driver lapping cleanly).

# Round 3 (27 Nov 2026, evening): 2x speed
Top speed 30 -> 60 m/s (speedo ~270 km/h), launch acceleration doubled so 0-90 % is still 2.5 s.
MK8's steering and drift turn rates (rad/s), spark timings and boost lengths are unchanged, so the whole course was doubled
(corner radii and straights x2, ~2 km lap) to keep corners taking the same time; road widened to 24 m because sideways
errors double at twice the speed. Stadium bowl now sized so it can never overlap the course. Tests 42/42; autopilot lap ~33 s.

## Round 4 — what makes MK8 driving *feel* good (27 Nov 2026)

Research findings and what changed in Turbo Loop:

| Finding | Source | Before | Now |
|---|---|---|---|
| Turning should cost speed, and a tight drift should cost more than a wide one, so the fast charge is a trade-off | design choice (not verified from a source) | drift kept 98.5 % of top speed at any line | tight 95.5 %, neutral 97.5 %, wide 99 %; grip turns lose up to 3.5 % at top speed |
| Drift start needs speed: MKWii only starts a drift above 55 % of max base speed | MKWii TAS wiki (Manual drift) | 7 m/s (12 %) | 55 % of top speed (33 m/s) |
| Two charge rates only: fast or slow. Fast needs the stick held well toward the drift, a zone of about ±45° around horizontal (soft drift) | speedrun.com MK8DX Advanced Techniques; Nintendo Life drifting guide | pad charge rate came from the steer amount | pad: fast when the stick is > 45.5° off vertical toward the drift; touch: fast past 15 % steer; keys/d-pad unchanged |
| Rider leans into corners and looks into the turn; the kart rolls slightly out | footage rounds 1-3 | driver fixed to the kart, kart roll 0.10 rad | driver leans in 0.26 rad, head turns 0.32 rad, kart roll halved to 0.05 |
| Suspension sells weight: squat on gas/boost, dip on brake, bounce on landings, buzz on grass | footage + game-feel practice | stiff body | spring on height and pitch, landing compression, road/grass vibration |
| Trick boost is short and strong | footage round 3 | 0.6 s at ×1.10 | 0.45 s at ×1.30 |
| Walls push you off instead of gluing you | footage | speed loss only | a sideways push that decays over 0.18 s (bonk up to 9 m/s, scrape up to 3 m/s) |
| Rumble and engine note reinforce every event | game-feel practice | sound only | pad dual-rumble (light while drifting, pulses on tiers, boosts, landings, walls); Android phone buzz for big events; engine surges on boost |

Bot check: laps 33.8 / 32.9 / 32.9 s (was 33.5 / 32.4 / 32.6), average speed 98.3 % of top (was 99.0 %), zero hard wall hits. Tests 44/44.

## Round 5 — what makes Mario Kart courses good, and Gull Cove (27 Nov 2026)

Owner asked for a course "as interesting and well designed as a Mario Kart course", original, same concepts. First build scored 3/10 by the owner
(bumpers and add-on ramps "terrible", looks plain, layout boring, road wrong, hard to read). Scores below are the owner's; mine were too generous.

### Sources and findings
| Finding | Source |
|---|---|
| A good MK8 track lives on drift flow: time to set each drift up; sections split by a ramp and a scene change; several route choices per lap | Kokiri Forest MK8 case study (Bone-Dry Dunes beat diagrams) |
| MK8 used underwater, flying and anti-grav sections to make courses varied; anti-grav sometimes an optional path; tracks redesigned for width and vertical use | Yabuki/Konno interviews (GameSpot, EDGE via Nintendo Everything) |
| Each course is built round one distinctive concept; straights need tricks (rails, walls) to stay fun | Ask the Developer Vol. 18, Mario Kart World |
| Theme gives a readable trajectory; music changes by section | Kotaku on Mount Wario |
| Lap 40-70 s; road must be readable (contrast, no fake dead ends); slower path easier; alternate paths within ~1-2 s; shortcuts need risk; mandatory jumps passable by beginners; zippers sparingly | SuperTuxKart track guide (fundamentals + advanced) |
| Corners progressively tighter, on-camber, speed variation within ±30 %, vista after a climb | Gamasutra "Rational approach to racing track design" |
| Splits, escalation, spacing key moments | Magnopus track design article |
| MK8 150cc staff laps: Water Park 40.7 s, Dolphin Shoals 45 s, Toad Harbor 50 s | MarioWiki course pages |

### Reference footage (frame grids)
- MK8DX Toad Harbor: narrow streets, buildings and stone walls right at the road edge, cobbles / tram rails / boardwalk surfaces, bunting and awnings overhead, strong sun with shadows.
- Mario Kart World Salty Salty Speedway: sandstone walls hugging the road, terracotta plazas, canals you race on, arches and bridges, bunting everywhere.
- Road width ~8-11 kart widths in streets (ours was 23).

### What Gull Cove does with it
Narrow walled streets with bunting, an old-town arch, an off-centre fountain (wide outside vs narrow inside with a pad), a canal (race on the water or the quay),
two climbing hairpins, a clifftop crest jump with the view, a banked lighthouse turn, a headland grass cut with pads, the sea cave with a ledge split, a floaty
3.4 s glide with rings, waves breaking over the beach boardwalk, a humpback bridge jump to the line. No add-on ramps and no bumpers (owner).
Automatic scorecard (design/score.js): pacing, corners, route choices (each timed), set pieces, height, hazard fairness, readability, robustness.
Tests 49/49.

## Round 6 — cave to finish (27 Nov 2026)
Owner: "From just before the cave all the way to the finish it feels broken. Cave entrance looks glitched and you can see through floor. After the jump is all wrong and the waves cant even be dodged."
Research: Mario Kart waves are never an undodgeable wall. In MKDS Cheep Cheep Beach the tide covers some corners and slows you; in Mario Kart World waves are ramps you trick off. MK8 glides are short, steered, and land on a wide area.
Causes found (sim + a new software renderer, design/softrender.js, because no browser was reachable):
- Every change of road surface left a 0.5 m gap where the ground showed through (strip skip rule).
- The cave was a heightfield with a hole plus a tube; the terrain step at each mouth slanted across the entrance and the floor beside the road was missing.
- Terrain kept the road's height past the cave mouth, so the glide flew over a green tongue of land, not the bay.
- The glide lasted 3.4 s and touched down 0.5 s before the first wave. The waves covered lat -1..9.5 of a -8..8 road: a centre-line driver was hit every time, and the sea lane could never be passed.
Fixes: one-piece cave (tube, rock dome, portal faces with a sandstone rim, solid floor); glide follows a set line (2.6 s), funnels into a wider landing deck; waves only reach the sea-side half (lat > 0.5), marked with wet planks and a lane line, and break 0.65 s apart (a timed "green wave" down the sea lane with dash pads); shoreline moved to ~20 m from the boardwalk.
Tests 56/56 (new: glide time, deck landing, touchdown-to-first-wave 1.5 s, centre and inland lanes never hit, sea lane clean for 58 % of entry times, both rings reachable).

## Round 7 — overnight MK8 comparison loop (28-29 Nov 2026)
Owner: "run a loop comparing this to mario kart 8 tracks and gameplay and improve it until it gets at least a 9/10 ... get a very detailed idea of how the tracks work". Chose: course only tonight (no CPU racers, items or coins).
New tool: design/softrender2.js + design/mini3.js — builds world.js in node against a small three.js subset with real canvas textures
(@napi-rs/canvas), instancing and a sun shadow map, and renders chase-cam views from the bot's actual line ({"lap":2} = one view every 2 s).

### How MK8 courses are put together (GameFAQs kirbydude385 turn-by-turn guide + MarioWiki layouts)
- Every course: 3 item-box rows per lap, each at the start of a new section (row 1 at/after the first turn, row 2 mid-lap set piece, row 3 just before the last set piece, usually the glide ramp).
- Section pattern: start straight -> first turn -> signature section -> set piece (anti-grav / loop / underwater / waterfall) -> glide ramp -> landing -> one or two turns -> line.
- A glide in nearly every course (Stadium, Water Park, Sweet Sweet Canyon, Thwomp Ruins, Twisted Mansion, Shy Guy Falls, Dolphin Shoals; optional on Mario Circuit).
- Shortcuts are mostly off-road on the INSIDE of corners (grass, sand, frosting) that a boost clears; 2-4 per lap. Plus tiered lanes (Stadium: inner raised / middle / outer with dash panels and coins).
- Splits everywhere in town courses (Toad Harbor: bridge vs boost ramp over water, canopy vs street, upper alley vs road, wall-ride vs tram road, downhill boost lanes, alley vs road, tram-station side path).
- Dynamic hazards are big, slow, readable and avoided by line choice (cable cars, Thwomps, Piranha Plants, Goombas, statues).
- Dressing: brand signs, banners, tents, crowds at the start and on corners, a landmark seen from much of the lap (statue, castle, city), animated background (boats, balloons, fireworks).
- Coins 25-50 per course on lines; not used here (owner: course only).

### Scorecard (my judgement vs MK8 first/second cup, 10 = as good as MK8) — start of the night
| Area | Score | Notes |
|---|---|---|
| Lap structure / sections | 8 | town -> canal -> hill -> clifftop -> cave -> glide -> beach -> causeway, same shape as MK8 |
| Corner flow | 7.5 | bot: 11 drifts, 7 blue + 2 orange mini-turbos a lap (orange only on the hairpins) |
| Route choices | 7.5 | 5 splits; MK8 town courses have more |
| Road presentation | 6 | town road pale cream tiles, same colour as the pavement: road edge hard to read |
| Trackside density | 6.5 | town good; hill third repetitive (same road, kerbs, walls, cypresses for ~15 s) |
| Landmarks / vistas | 6.5 | lighthouse, Gull Rock |
| Dynamic hazards | 6 | waves only |
| Set pieces | 8.5 | canal, crest, banked turn, cave, glide, waves, hump bridge |
| Readability | 8 | chevrons, arrows, split signs |
| Polish | 6.5 | camera inside buildings in narrow streets, daytime lighthouse beam streak, huge crystal at the cave exit |
| Overall | ~7.0 | |

### Rounds 1-7 (night of 28 Nov)
1. Town/promenade/causeway road: grey cobbled setts with light kerb stones (was pale cream tiles the same colour as the pavement). Start grid boxes.
2. Camera kept inside the street walls (1.6 m margin, 2.2 m in town streets) - it used to swing into building fronts in left-handers.
3. Removed the daytime lighthouse beam planes (read as a white streak in the sky); cave crystals kept away from both mouths and smaller.
4. Hill climb dressing: grandstands with crowds, roofs and front banners on the outside of both hairpins, flag poles, original sponsor boards on the outside of hill/cliff corners (GULL COLA, SEA SPRAY, LEMON BAY, CLIFF CAFE, TURBO TYRES, SALTY'S), lemon terraces, a hilltop chapel landmark.
5. Town detail: window boxes with flowers (aligned to the facade windows), hanging shop signs (fish, cafe, ice cream, boats), chimneys, a patterned terracotta piazza floor, cobbled canal quay, canal lamps moved onto the stone edge.
6. Beach: GULL COVE BEACH arch over the landing deck (a target for the glide), lifeguard towers, surfboards, towels, a crowd watching the waves; sand-textured verges.
7. Beach-corner sand cut (MK Stadium last-turn style): dash pad on the inside edge; with the pad the cut is 0.18 s faster, without it the sand costs ~0.9 s.
8. Lighting rebalanced: hemi 0.9 -> 0.58, sun 0.85 -> 0.72. Sky + sun used to add up to ~1.6x on flat ground, burning sand/pavement/white walls to flat white and making grass neon.
9. Harbour Ferris wheel on its own pier (rotating, gondolas stay level) - landmark from the start, causeway and beach corner. Grass verges textured.
10. Start-line party: seaside grandstand facing the grid, flags on the sea wall, balloon bunches on the gate. Crowd roar ambience (louder past the stands, piazza, hairpins and beach), sea-ambience zone names fixed.
11. Town pavements widened to a kerb's width (walls 8.1 -> 8.9 / 7.6 -> 8.4) and the fountain's collision sits 0.45 m inside its stonework (forgiving, as in MK).
Draw calls 369 -> ~430, triangles 478k -> 751k (mostly instanced trees/crowds). Tests 56/56.
12. Waves: a blue crest with a foam lip rolls in from the waterline during the 1.2 s warning, stands up at the fence, then the foam floods only the sea lane (was a static dome rising out of the sand).
13. Cave readable on a phone: festoon lights along both sides of the roof, cat's eyes on the edge lines, warm glow in the rock, lighter cave asphalt, less dimming (hemi 0.58 -> 0.46 inside).
14. All crowds bob (promenade, start stand, hairpin stands, beach), only the crowds within 170 m are updated each frame.
15. Town houses step back 3-6 m on the inside of sharp corners (little plazas) - the camera no longer has a house corner filling a third of the screen.
16. Sponsor banners mounted on the wall face (MK barrier style) under the chevrons (they used to overlap); chevrons batched into 3 meshes: draw calls 419 -> 269.
17. Far coast: hazy rounded hills with white villages ringing the bay at 1.75-2.1 km.

### Scorecard after round 13 (my judgement vs MK8)
| Area | Start of night | Now |
|---|---|---|
| Lap structure / sections | 8 | 8.5 |
| Corner flow | 7.5 | 7.5 |
| Route choices | 7.5 | 8.5 |
| Road presentation | 6 | 8.5 |
| Trackside density | 6.5 | 8.5 |
| Landmarks / vistas | 6.5 | 8.5 |
| Dynamic hazards | 6 | 7 |
| Set pieces | 8.5 | 8.5 |
| Readability | 8 | 8.5 |
| Polish (unverified on his phone) | 6.5 | 8 |
| Overall | ~7.0 | ~8.3 |
Gaps to MK8 that need the owner's OK: music (MK8 always has it, changing by section), a moving hazard (trams/boats - MK8 town courses have one), a minimap.
16. Piazza split fixed for real: the collision island (a 58 m lozenge, lat -1.5..4) had only a round basin drawn at the road centre, so karts bounced off an invisible wall 25 m either side of the fountain and drove visually through the basin's left half. Now the island is drawn exactly on the collision line: stone kerb, clipped hedges with flowers, a pool with little jets, the fountain centred on the island, and a blue split sign on the nose.
17. Cave divider: the flat dark striped "curtain" is now lumpy rock in the cave's own colours (faces lean back from the collision line, never over a lane), with crystals on it and a lit split sign on its nose. score.js now counts real split signs in world.js (it was a hard-coded 2 while none existed).
18. Wave landing zones on the boardwalk: a light shallow-water film with foam lines over pale wet planks (was a dark teal-grey mat).
19. New gate in check.sh: design/audit.js ray-tests the whole lap against every drawn triangle. It fails the build if anything solid is drawn inside the area karts can drive (they would pass through it) or if a wall line has nothing drawn on it for 10 m or more (an invisible wall). First run found and this round fixed:
   - the arches (old-town gate, both canal footbridges): their rings came down 1 m inside the walls, onto the quay and the street. Rebuilt as rings standing outside the wall lines, still clear at kart-roof height.
   - flower pots and crates on the town/canal/promenade pavements inside the kartable strip: moved against the facades.
   - canal lamps standing in the road before the canal wall starts: now only on the wall.
   - trees and rocks scattered inside the headland grass cut (a cypress stood in the cut): scatter now never places props inside the walls.
   - the beach-corner sand cut: the sand sheet was flat while the karts' ground keeps the corner's banking, so karts sank up to 1.8 m into the sand. The sand now follows the driven ground.
   - the canal water surface sat up to 0.6 m above the canal bed near the canal wall (karts half under water): now follows the bed.
   - invisible walls: the promenade's left side (crowd stood 1.2 m behind nothing) now has sponsor-banner crowd barriers; the headland's right side has a low stone wall; the beach-corner sand cut's outer edge has posts and rope; the boardwalk ropes are vertical ribbons (they were flat and vanished edge-on).
20. audit.js also checks the visible floor against the ground the sim drives on. It found the corner onto the canal (100 m before the canal proper) drawn as a flooded road: water flush with the road on the left half and a sand-coloured hole down the middle, while karts drove on plain road. That corner is now a cobbled street with pavements; water, the canal bed, the quay and the canal kerb are drawn only where the canal really is, and the strip under the canal wall is paved where the wall tapers. Only one 0.5 m seam left at the start line.
21. Hill third landmark: a two-tier stone aqueduct (43 m, Pont du Gard style) striding down from the clifftop towards the town. The hill road passes under it twice (after leaving town, and between the hairpins); seen from the canal exit, both hairpins and the clifftop. It works out where the road crosses it and stands its lower piers 1.4 m outside the walls, so the arches over the road clear the camera. Water in the channel on top. camaudit.js (new): replicates the game's chase camera over a bot lap and weaving/wall-hugging laps; the kart is never hidden for more than a frame (bunting) and the camera never clips a surface.
22. Banked corners: the bank now tilts only the road and its kerbs; beyond the kerbs the ground stays level (sim.js groundAt). On the beach corner the open sand cut is on the low inside of the bank, so the ground kept sinking all the way across it, 3 m down at the rope and below sea level, and the sea showed through as a lagoon on the cut. Verges, pavements and the grass dash pad now simply follow the ground. audit.js also fails on any drivable ground under sea level.
23. Road heights now use a monotone cubic through the keyframes. The old per-interval smoothstep flattened the road at every keyframe, so the hill climb surged between 0 % and 10 % gradient five times (a lumpy, terraced climb) and could throw the kart into a 0.3 s hop entering hairpin 1. Now the climb runs a steady 2.5-7 %. Crest jumps launch only if the road really falls away below the kart's flight path for the next 0.15 s, so the clifftop crest and the humpback bridge give one clean jump every lap (lap 1 used to launch, touch down after 0.03 s with a trick boost, and launch again).
24. Canal: the water lane now eases in and out over 22 m cobbled slipways (was a 1 m dip over 8 m at 60 m/s, felt as a drop then a kick). The water surface stays level and the slipways rise out of it, instead of the water sloping uphill.
25. Phone budget: camera near plane 0.5 m (was 0.1) for 5x the depth precision, so road paint, kerbs, pavements and the wet lane don't shimmer in the distance (camaudit: the camera never comes within 0.6 m of anything). Crowds, lemon groves, flower bushes, pots, crates and window boxes no longer cast sun shadows (they are instanced, so three.js r128 draws every instance in the shadow pass every frame): shadow pass 525k -> 185k triangles; trees, buildings, walls and the aqueduct still cast.
26. Waves read better (visual only, timing and collision unchanged): brighter turquoise swell, foam cap and flood in unlit white (they rendered grey in the shade of the Lambert lighting), and 8 spray puffs per wave thrown up along the fence as it breaks.
27. Fountain island hedges a lighter green (they read almost black at a distance).

### Scorecard after round 27 (my judgement vs MK8, 23:50)
| Area | Start of night | Round 13 | Now | Why it moved |
|---|---|---|---|---|
| Lap structure / sections | 8 | 8.5 | 8.5 | |
| Corner flow | 7.5 | 7.5 | 8 | smooth hill climb (no surges or hops), 6 corners long enough for an orange mini-turbo, canal slipways instead of a dip |
| Route choices | 7.5 | 8.5 | 8.5 | |
| Road presentation | 6 | 8.5 | 8.5 | |
| Trackside density | 6.5 | 8.5 | 9 | aqueduct over the hill road, banner barriers on the start straight |
| Landmarks / vistas | 6.5 | 8.5 | 9 | aqueduct (seen from town, canal, both hairpins, clifftop) |
| Dynamic hazards | 6 | 7 | 7.5 | waves read better (white foam, spray); still the only moving hazard |
| Set pieces | 8.5 | 8.5 | 9 | the fountain split is a real island now, passing under the aqueduct twice |
| Readability | 8 | 8.5 | 9 | split signs on both split noses |
| Polish (unverified on his phone) | 6.5 | 8 | 9 | every wall now has something drawn on it, nothing drawn where karts drive, no sinking sand or lagoon, no flooded corner, arches clear the karts, steadier depth on phones; checked by audit.js/camaudit.js on every build |
| Overall | ~7.0 | ~8.3 | ~8.7 | |
28. Static instanced props (trees, palms, lemon groves, pots, rocks, lamps, flowers, crystals...) are split into 300 m chunks, each with a bounding sphere around its own instances, so three.js culls the chunks behind the camera and outside the sun's shadow box (r128 never culls an InstancedMesh by default, so every instance of every set was drawn twice a frame). About 16 % fewer triangles in the main pass and far fewer in the shadow pass, for +84 draw calls (288 -> 372). Crowds and boats stay whole (they animate). spherecheck.js (in check.sh) proves every vertex of every chunk is inside its sphere, so nothing can pop.
29. Clifftop: a red-and-white GULL COVE GP banner gantry 18 m before the crest, so the jump is announced from the far end of the straight (MK8 marks its jumps with overhead banners). Posts outside both walls.
30. Bay life: three boats out in open water sail slow circles (only circles 12 m clear of every shore and clear of the glide corridor). Two moored boats sat inside the glide corridor where the karts fly lower than their masts (a kart steering to the edge of the funnel would have flown through a sail); they are moved out until 14 m clear.
31. Town corner arrow signs are flat on the house fronts like the chevron boards (they stuck 1.8 m out over the street at 1.7-3.5 m, at camera height, and the camera could pass 0.4 m from their edge). audit.js now also scans 1.8 m and 2.6 m above the road (kart roof in a hop or a jump), and fails on anything solid in the glide corridor (rings excepted).
32. Island flowers smaller (they read as big gems up close). camaudit.js got medL/medR drivers that hug both split islands: the camera never clips the island, the fountain or the cave divider.

### Scorecard at 02:10 (after round 32)
Same as the 23:50 table except Polish 9 -> 9 (more hidden faults found and fixed: town signs at camera height, boats in the glide corridor) and Corner flow 8. Overall ~8.7. What still keeps it from a clear 9 needs the owner's say: music (MK8 always has it), a second moving hazard (MK8 town/harbour courses have trams or boats crossing), and a minimap.
33. Road surface sound (course identity under the wheels, like MK8): cobbles rattle (town, promenade, quay, causeway), piazza tiles tick, the boardwalk planks thrum at every joint (a pulse that speeds up with you), the canal water hisses; asphalt stays quiet. All noise-based, levels set offline with a numpy model of the Web Audio graph to sit 17-20 dB under the engine at full speed (the grass rumble sits 16 dB under). Not heard on a device yet.
34. stublap.js (in check.sh): one full demo lap of the real game script against stubbed three.js and Web Audio, checking the lap completes and the audio graph is still alive at the end (the game's audio update swallows exceptions by switching the engine sound off, so a bug there would be silent). Tried a crowd behind the clifftop wall at the crest; the 2.2 m retaining wall hides it from the road, so it was taken out again.
35. Balconies: their x came from the balcony's own spot on the facade but their z from the facade centre, so on angled streets they floated up to 2 m off the wall into the street at 3.5 m. The chase camera (3.45 m up, 2.2 m from the wall) flew straight through one in the town esses. Both now come from the same point. camaudit.js now tests the real near-plane box (0.5 m, fov up to 62 deg, landscape phone) and stays at 0-2 single-frame grazes on any line.
(The session paused from about 02:20 to 05:40 local time, so there were no rounds in that window.)

## Morning 29 Nov: owner said "finish up what you need and implement" (taken as yes to music, a moving hazard, a minimap)
36. Harbour tram (moving hazard, Toad Harbor-style): runs up and down the seafront lane of the promenade (lat +6.2, right side) between s 30 and 122, eased into each end (cosine, 9 m/s average). Rails, painted end-of-line blocks (flat, nothing to hit), overhead wire on poles outside the sea wall, a red-and-cream tram (13 m, cab at each end, headlights, "1 GULL COVE" boards, pantograph) and a bell while it is within 110 m ahead. On lap 1 it is 110 m ahead running away from the grid. Hitting it spins you (existing sim tram collision). New tests: a kart that stays in its lane is always hit; a kart that reacts 0.4 s after the tram is 100 m ahead (coming off the humpback bridge at full speed) always gets by; the centre of the road is never touched. The bot never hits it in 3 laps.
37. Minimap: top-right under the pause button (clear of the touch buttons and the steer zone, taps pass through), course outline seen from above (not mirrored), the glide dashed, yellow start tick, red dot for the tram, yellow arrow for you. Checked by drawing it offline.
38. Music: an original seaside calypso "Gull Cove" in F major, 140 BPM, 16 bars (27.4 s): steel-pan lead, off-beat chord stabs, bouncing bass, kick, rim and shaker. Rendered in plain JS one bar per slice (about 28 ms each on this machine, 53 ms to finish), then looped sample-exactly. Measured: -15.9 LUFS, peak 0.89, seam jump 0.014; played at x0.34 in a race (about 2.5 dB under the engine at full speed), x0.22 on the menus, 6 % faster on the final lap.

## 39. MK8 expert scorecard (29 Nov 2026, 08:50)
Scored with the new `mk8-design-expert` skill (10 weighted categories): **8.0 / 10**. Drift and mini-turbo 7 (orange 2.18 s and
purple 3.65 s vs real DX builds 1.43-1.83 / 2.20-2.79 s: the "Default" threshold row 250/660/1100), handling 9, course flow 8
(route choices only save 0.12-0.22 s), camera 8 and speed feel 8 (capped until checked on 3+ MK8 courses), presentation 8.5,
HUD/touch 8.5, audio 7.5 (no change at section seams), other boosts 8 (rocket start one tier), race systems not scored.
Ranked fixes (none applied, owner to choose): 1 Lv10 thresholds 242/514/786, 2 graded rocket start, 3 music change at seams,
4 risky routes worth 0.3-0.5 s, 5 drift ends below 50 % of vmax, 6 corner 4 run-in (0.50 s). Racer framing: Pip projects like
the old kart (rear tyre ~103 % of screen height in the static chase view); heavies 30 % of width vs Pip 22 %, wheels at the bottom edge.
Glide note: the glide sets speed to at least 1.1 x vmax (not "holds entry speed" as the skill's baseline says).
Doc: "Turbo Loop vs Mario Kart 8 scorecard" (claude.ai artifact TQudD75hNZbkaP6Vdszc96).

## 40. Expert review changes (29 Nov 2026, 09:20-09:40; published 09:36 as version 1795916188-fa36)
The `mk8-design-expert` review (design/expert_review_2026-11-29.md) scored 7.5/10 and found what round 39 missed: mini-turbos
barely added speed (blue +1.5 % only at its end; MK8 reaches x1.1 in ~10 f), no rocket start on touch, camera framing drifted
with the new racer (Pip 22 % of width, wheels on the screen edge), loose touch fast-charge (15 %), a drift held into a jump lost
its charge, and callouts could overwrite FINAL LAP!. Implemented items 1-9 (item 10, rival racers, is the owner's call):
1 spark ladder Lv10 242/514/786 (orange 1.71 s, purple 2.62 s) · 2 boostAccel 60 constant (x1.09 in 9 f), glide floor 1.1 x vmax,
per-pad dash time (sand cut 1.5 s) → routes 0.27-0.32 s · 3 camera 6.0 m back / 3.8 m up (Pip 17.5 % wide, 56-92 % high) ·
4 phone rocket start = hold DRIFT on the countdown, rev (engine ~182 Hz, nose lift, exhaust puffs, rumble), no hop through GO ·
5 graded start: >2.2 s stall, 1.6-1.2 rocket 1.2 s, 2.0-1.6 or 1.2-0.6 good 0.5 s · 6 music silent on the count, all stems restart
on GO, final-lap sting (F-A-C-F) + 1.2 s duck + restart at x1.06, callout priority · 7 four stems with section mixes (town /
hills / cave lowpass 650 + echo / glide / beach) · 8 touchFast 0.30, bar dims on slow charge, knob rim shows next tier ·
9 drift ends below 50 % of vmax; take-off mid-drift fires the stored mini-turbo.
Extra fix: width zones wrap across the start line (promenade s0 -40 never applied before the line → 0.5 m dip; audit floor
mismatches 1 → 0). Tests: test.js 66/66, new stubstart.js 15/15 (in check.sh), check.sh ALL CHECKS OK, camaudit hidden 1/845.
Bot lap 41.2 s (score.js). Stem note: town mix within +0.22 dB RMS of the old mix; peaks up to 1.06 (linear stems, old mix
soft-clipped), safe under the 0.34 x 0.55 downstream gain.

## Round 41 (29 Nov 2026): rival racers
- 7 CPU rivals (Dash, Bruno, Marlo, Tusk, Gilly, Rumble, Pebble) on a 2-wide grid; Pip starts at the back. Each follows the planner bot's baked flying lap (`racingline.js`, made by `design/bakeline.js`) by pure pursuit on its own lane offset, drifting where the line drifts (~30 mini-turbos a race).
- MK8-style formation governor (`formationMul`): a CPU far ahead of its slot and out of view is held back (floor x0.86), never boosted, and runs x0.985 within 30 m of the player. Hold line staggered by slot (50 m back slot to ~84 m front slot) so held CPUs string out instead of bunching.
- `cpuAvoid`: CPUs steer round a kart in their lane within 10 m on the side with room, give room alongside, and lift briefly when boxed in. `bumpKarts`: overlap pushed apart by weight (light 1, medium 1.4, heavy 2.2; radii 0.82/0.9/1.05 m from measured kart widths); the kart behind loses speed, the one ahead gets half a shove.
- CPU starts: 35 % rocket, 40 % good, 25 % plain. Place shown top-left (gold/silver/bronze/blue, pops on change), rival dots on the minimap, Pip's head turns to a rival alongside, results show "Nth PLACE", the full order and a place callout.
- Rivals baked to vertex colours: ~6-9 draw calls each instead of ~35.
- Sim results (3 laps, 8 karts): every CPU finishes, 0 hard wall hits, 0 respawns, CPU laps 43-48 s. A player driving at CPU pace finishes ~2nd; 3 % slower ~3rd-5th; 7 % slower ~6th.
- Tests: test.js 80/80 (14 new rival checks), stubstart 21/21 (5 new: grid, drive-off, place HUD, results order, place callout). Render: `design/rivals_r41.jpg` (grid, 6 s, 20 s).
- Not verified here: frame rate on his phone with 8 karts, and how the head-turn and bumps feel (no WebGL or sound in this workspace).

## Round 42 (29 Nov 2026): owner playtest - walls had no penalty, track felt narrow
Owner: "There doesn't seem to be any penalties for hitting the walls. The track feels narrow." He picked MK8-style walls and everything ~35 % wider.
- Walls (`sim.js`, T.wallDrag/wallLoss/wallKiss/wallHeadOn): a glancing hit costs 8-22 % (4-40 deg) and bounces the kart off (30 % of the angle reflected, shove up to 6 m/s); touching a wall drags 30 %/s; head-on (>40 deg) keeps 30 % and ends the drift. Before: 3-6 % once, and sliding along a wall cost nothing, so wall-riding round corners was free. Measured: 10 deg keeps 88 %, 30 deg 81 %, 60 deg 30 %; a driver who rides the outside wall of every corner is 5.7 s a lap slower than a clean line (was 3.3 s, with 1,000+ wall frames a lap at no cost).
- Feedback: wall sparks at the contact side (player and rivals), a clank + scrape on impact, a grind while rubbing, rumble and a small shake.
- Width (`WIDEN` = 1.35 in `sim.js`): every road half-width x1.35, pavements keep their real width, walls move out with the kerb; lanes, pads, waves, rings, the tram and the glide funnel move with the road edge they sit by. Wall-to-wall now 21.7-28 m on most of the lap (was 16.8-20.5), narrowest 21.7 m = 0.36 s at top speed. Cave crystals kept clear of the new wall line (audit found 6 drive-through points; fixed).
- Crest jumps: no touch-and-go re-launch within 0.25 s of landing (the faster lines on the wider road found a double hop on the bridge).
- CPU rivals: line re-baked; lanes spread x1.35; per-side lane clamp 2.2 m in; wall sense (steer away when 0.4 s from a wall, lift if it will hit hard, keep the drift); fixed a drift-hold timer bug that held every drift 0.25 s too long; drifts held through short gaps in the line. CPU laps 43-45 s, ~3 wall touches a lap each, 0 hard hits.
- Tests: test.js 86/86 (6 new: three wall-hit costs, wall-riding slower than clean, narrowest road in metres and in seconds). check.sh ALL CHECKS OK. Before/after: `design/widen_r42.jpg`.
- Expert blind spots (owner asked why the MK8 expert missed both): it only compared against written MK8 numbers. Walls have none, so it only checked that walls don't stick. It judged width in kart widths, not seconds at our speed, and reviewed before rivals existed. Fix proposed: feel tests in every review, "no source" isn't a pass, "differs on purpose" needs the owner's words, re-check after big changes, owner playtest notes become permanent checks.

## Round 43 (29 Nov 2026): MK8 DX footage on the owner's PC - camera, speed, road width
Owner: "the pc is on and you can watch the footage needed and improve the game and the expert". Built-in browser on stevies-pc, own tab (the pane's first tab is internally "seed": not touched), frames analysed in the page with canvas pixel reads (Downloads folder access was declined by the permission check, so no grids were saved; measurements were read off pixels and screenshots).

### Sources
| id | URL | timestamps | res@fps | notes |
|---|---|---|---|---|
| V13 | https://www.youtube.com/watch?v=JYt4RV9E7NU (Wii Daisy Circuit 150cc WR 1:47.515, DX) | 10.0 (start, stationary), 53.20-53.27 (5 consecutive frames) | 1920x1080@60 | Koopa, standard-size kart |
| S1 | https://www.youtube.com/watch?v=GqzCKAZ2apQ (Mario Kart Stadium race, DX) | 20.0 (start grid, stationary) | 1920x1080@60 | Mario, Standard Kart |
| V9 | https://www.youtube.com/watch?v=iylfOK-LuIE (Mario Circuit 150cc WR 1:43.830, DX) | 14.5 (drifting) | 1920x1080@60 | Birdo |

### Method
- Ground-plane horizon from objects of equal width at two depths (width is proportional to rows below the horizon): V13 start-line checker tiles (148 / 174 / 212 px at rows 589 / 629 / 686 -> horizon row 365), S1 grid boxes (344 px at 615, 541 px at 745 -> row 388).
- Focal length from the square checker tiles (row heights vs widths): f = 978-1004 px -> vertical FOV ~57 deg.
- Speed: dark paving joints tracked over 5 consecutive frames in V13 (3 joints), depth from the same pinhole model with the kart's rear width as the unit.

### Measurements
| metric | MK8 DX | Turbo Loop before | after |
|---|---|---|---|
| ground horizon, % from top | 33.8 (V13), 35.9 (S1) | 28.7 | 34.9 |
| kart bottom (rear wheels on the ground), % | 85.4 (V13), 84.0 (S1), 84.3 (V9) | 92.4 | 85.2 |
| kart top, % | 49.8 (Koopa), 57 (Mario) | 55.6 | 52.1 |
| kart width, % of screen width | 13.5 (Koopa), 16.6 (Mario Standard Kart) | 17.9 | 16.2 |
| vertical FOV | ~57 deg (square tiles) | 55 (+2 speed, +5 boost) | 57 (+1.5 speed, +5 boost) |
| camera pitch | ~9-10 deg (from horizon + f) | 12.5 | 9.3 |
| camera height / distance | ~1.6-1.75 kart widths up, ~3.1 kart widths to the rear wheels | 3.8 m / 6.0 m | 3.35 m / 6.55 m behind the kart centre |
| speed in kart widths per second | 44.7 Koopa-kart widths/s with 8 coins (0.727-0.766 per frame, n=3 joints) = ~36.6 Standard Kart widths/s; ~35 at 0 coins | 33.7 (60 m/s / 1.82 m Pip) | unchanged (match within ~5 %) |
| road width, start straight | Stadium ~12 kart widths | 9.4-11.5 (before round 42) | 12-16 (round 42) |
- The 27 Nov hypothesis "horizon 25-30 %" was a visual vanishing-point read of distant (sloping) road; the local ground horizon measured from equal-size markings is 34-36 %. MK8's camera is lower and looks flatter than ours was.
- Not measured this round: wall-hit speed loss (no clean wall contact in these runs), spark timing on a known build, section lengths. Audio still not captured.

### Change made
- Camera 6.55 m back, 3.35 m up, pitch 9.3 deg, FOV 57 (+1.5 at speed, +5 boost). Copies updated in `design/camaudit.js` (near-plane box widened to 64 deg) and `design/softrender2.js`. camaudit: 0 clipping frames, 2 hidden frames at the glide rings (as before). Before/after: `design/camera_mk8_r43.jpg` (cyan line = MK8 horizon 35 %, red = kart bottom 85 %).

## Round 44 (29 Nov 2026): second footage session - spark timing, drift pacing, wall hits
Same method as round 43 (built-in browser, own tab, in-page canvas; "seed" tab untouched).
- **Spark timing (V13 Daisy WR, lap 1):** rocket start fires at 13.88 s (video time). First drift: hop ~14.6 s, small pre-sparks 14.72-14.84, blue sparks 14.96-15.56, released as a blue mini-turbo at 15.60 (electric blue flash, then flame 15.7-15.9). Second drift: hop ~16.0, blue 16.3-16.6, released 16.7. So the WR driver chains short drifts and cashes blue mini-turbos after ~0.7-1.0 s, even along straights. Consistent with a high-MT build (blue at 0.67-0.79 s, Lv 11-20). Turbo Loop's Lv10 blue at 0.81 s is in range: **no change**.
- **Drift pacing (V13 lap 2, 54.5-62.0 s, every 0.5 s):** in a drift in 12 of 16 samples (~75 %), one boost, one jump. Turbo Loop's planner bot drifts 52 % of the lap. WR drivers drift far more than the corners require, so this is a driving-style difference, not a track one: **no change**.
- **Wall hits:** the WR runs have none. The only wall-slam clip found (J7LvK8EdIDU, a 200cc tips short) is a 30 fps vertical crop with overlays, too small to measure speed loss. **Still unmeasured**; the round 42 wall values stay an estimate. Best next source: a full-screen 60 fps casual or 200cc race with a visible wall hit.

## Round 45 (29 Nov 2026): custom drivers made easy (owner will make his own in Tripo)
Owner: "I will be replacing the drivers in the future with custom ones I make in Tripo. So make sure that is easily able to be done."
- `swapDriver()` in racers.js, `DRIVER_MODELS` + `loadCustomDrivers()` in game.html, hands moved to their own group, rival merge keeps driver and hands separate. How-to in RACERS.md ("Custom drivers").
- Verified in real three.js r128 (owner's PC, built-in browser, a blank page with the artifact-like CSP `default-src 'self'`): GLTFLoader 0.128.0 from jsdelivr loads, textures decode via createImageBitmap with no CSP violations, the model fits on a normal and a merged racer, the built-in animal and hands hide, the head turn rotates the head bone +0.8 rad about the kart's up axis and +0.3 about forward.
- Not verified: inside the real artifact frame (needs a GLB in the artifact; do it with his first model). check.sh ALL CHECKS OK.

## Round 46 (29 Nov 2026): middle third rebuilt, corner variety and height from terrain, coin lines placed
Owner approved the MK8 expert's track fixes ("All of them"); this round builds fix 1 (middle third), fix 3 (corner shapes and height) and places the coin lines of fix 2 (the coin system itself is in `coins.js` / `game.html`, not this round). Brief: `design/expert_track_review_2026-11-29b.md`. Before files kept as `sim_v12_pre_r46.js`, `world_v11_pre_r46.js`, `design/racingline_pre_r46.js`.

### What changed, by section
- **Layout (sim.js `TRACK_SEGS`).** Segments 0-12 and 20-28 are unchanged and sit exactly where they were (canal 110.8 m and causeway 82.9 m free lengths, so the cave, glide, beach and the hard-coded coast stay valid). Rebuilt 13-19: the street between the hairpins is 120 m (was 80); clifftop straight 109 m with the crest jump moved to its first half (lands ~15 m before the sweeper); new fast right sweeper R200, 28 deg, out towards the cliff edge; the lighthouse turn is a new **`C` segment** (curvature ramps linearly from 1/150 to 1/42 over 158 m, 138 deg: a tightening corner with a late apex, banked 14 deg where it tightens); headland right sweeper R160, 60 deg, grass cut on its inside; a 50 m dive straight into the cave mouth. Lap 2,776 -> 2,900 m. Min distance between separate road parts 56.6 m.
- **Old town (heights only).** The streets climb from 2 m to a 9.2 m brow at the end of the esses and drop 2-2.5 m into the piazza (the fountain appears over the crest), then fall to the canal. Vertical radius kept above ~250 m so nothing launches.
- **Hill (world.js).** The town carries on up the hill: the cobbled street continues (setts, pale kerb stones and pavements instead of asphalt and grass verges), terraced houses behind the 1.5 m parapets on both sides with 10 m foundations for the slope (houses built by the town loop, so they get the same window boxes, balconies, chimneys, awnings), clear of the aqueduct piers and the hairpin grandstands; washing lines across the street between the houses (lowest point 5.6 m, above the camera), wall lanterns, a café terrace with tables, umbrellas and string lights on the downhill side between the hairpins. The old sparse hillside village is gone (replaced).
- **Clifftop and lighthouse turn.** Paved corniche (big grey-beige stone slabs) instead of plain asphalt, dashed centre line, two painted turn arrows before the tightening turn, GULL COVE painted across the straight; land side: the last houses of the hill town behind the retaining wall with flower boxes on it; sea side: a 0.45 m kerb wall with a white rail, a grass strip to a real cliff edge 3.5 m past the rail (the coast polygon now follows that edge; beyond it the ground drops straight to the sea bed), a rock face down to the surf, a foam line at the cliff foot, 7 sea stacks (tapered rock columns with grass caps and foam rings), 4 boats moored under the cliffs, seafront lamps with pennant strings along the rail, more gulls.
- **Lighthouse.** Moved from the centre of its turn (never on screen there) to a rocky promontory just outside the exit of the new tightening turn, the spot found by scanning the camera's view over the bot's lap: tower, gallery, lamp, keeper's cottage, flagpole, rocks heaped into the surf.
- **Headland and the dive.** Houses along the outside of the headland sweeper; flat wildflower clumps on the grass cut (under 0.15 m: the cut is drivable), a windmill with turning sails beyond the meadow wall; the road dives 9 m off the headland (31.5 m at the lighthouse point -> 22.5 m at the cave mouth, steepest ~8 %, no launch) through a rock cutting with crystals, festoon bulbs and portal lanterns, under a stone gate with a GULL ROCK CAVE banner. Glide now starts at 21 m (was 24).
- **Coins** (`courseFeatures().coins`, 44 per lap in 11 clusters of 3-5, all on paved road inside rl/rr, max sideways step 0.25 m per metre): T1 inside line (4), piazza inside lane right of the fountain (4), canal water lane (4), hairpin 1 inside kerb (4), hairpin 2 inside kerb (3), clifftop sweeper arc to the turn-in (5), lighthouse turn late inside line (5), the dive into the cave mouth (4), cave ledge lane (4), boardwalk sea lane between waves 2 and 3 (4), beach corner inside kerb (3). None on grass cuts, medians, jumps, the glide or the sea. The planner bot, which ignores coins, drives through 23-26 a lap; the rest need the risky lane or the tight line.

### Corners before -> after (bot flying lap, lap 2)
| # | before | after |
|---|---|---|
| 1-8 town | R60/65/65/60/70 arcs, 1.2-1.5 s each | unchanged shapes; esses now climb to the brow (1.27 / 1.45 s) |
| 10 leave town | R70 -100, 1.62 s | same, 1.90 s |
| 12 / 14 hairpins | R55 +/-170, 2.50 / 2.55 s | same, 2.50 / 2.55 s |
| 16 | lighthouse R80 -100, 1.75 s (100 % drift) | sweeper R200 +28, 1.25 s, flat out (0 % drift, 75.6 m/s avg) |
| 17 | - | lighthouse turn, tightening 150 -> 42 m, -138 deg, 2.18 s (73 % drift); radius variation inside the corner 0.68 (every other corner 0.00) |
| 18 | headland R90 +50, 1.18 s | headland sweeper R160 +60, 2.62 s (62 % drift: short drift) |
| 20-27 | cave R90 +45 / -25, glide R300, beach R85 -110, kink | unchanged |
Time per lap by path radius: straight 20.7 -> 19.5 s, **sweepers 110-250 m 1.1 -> 5.0 s**, drift band 65-110 m 11.7 -> 10.5 s, tight < 65 m 8.5 -> 9.4 s. Corner types: drift arcs, hairpins, esses, fast sweepers, a tightening corner. Not reached: the expert's optional probe "one corner where the bot dips below 80 % without a drift" (lowest speed 48.8 m/s = 81 %).

### Height
Road profile every 2 s of the bot lap, before: 2 2 3 4 4 3 1 3 9 15 19 25 28 28 30 29 24 6 3 2 2 m; after: 2 2 5 9 5 2 2 4 10 15 18 24 29 31 32 28 25 21 3 3 2 2 2 m. Total climb 35 -> 41 m, road descent (glide excluded) 14 -> 23 m. New: the brow into the piazza and the dive into the cave. The coast (34-46 s) is still flat (2-3 m): not in this brief.

### Measured (soft render, same formulas as round 45)
| metric | round 45 | round 46 | MK8 / target |
|---|---|---|---|
| detail, middle third frames (13.5-30 s), mean | 14.3 | **26.7** | Stadium 23.2 |
| detail, middle third, lowest frame | 12.9 | **19.2** | Stadium lowest 14.2; expert target >= 18 |
| detail, whole lap mean (`design/r46_metrics.py`) | 19.4 | 26.0 | |
| water in view on clifftop frames (%) | 5.3, 3.6, 0.3 | 15.9, 10.1, 0.3 | expert target >= 15 |
| tall objects 0-12 m outside the walls per 100 m, left/right (`r45_density.js`) | hill 31/56, clifftop 5/18, headland 5/0 | hill 79/99, clifftop 112/21, headland 95/51 | >= 25 on one side |
| lighthouse in frame (`design/r46_landmarks.js`) | 9.0 s/lap, 0.00 s of its 1.77 s turn, max 36 % of frame height | 12.0 s/lap, **2.22 s of its 2.43 s turn**, max 85 % | >= 2 s inside its turn |
| scene draw calls / triangles (softrender2 DRAWSTATS) | 402 / 794k | 446 / 889k | |
| main-pass draw calls / triangles per chase view in the middle third, after frustum culling as r128 does it (`design/r46_drawcost.js`, 11 views) | 170 / 595k | 208 / 657k | |
Water on straights is geometry-limited: from a camera 3.35 m above the road, sea beyond a cliff edge ~17 m to the side only fills a thin wedge under the horizon (~4-5 % of the lower frame), whatever the cliff height; the big sea views come where the road turns towards the sea (crest landing and sweeper). Small static prop sets (rail posts, flower boxes, lanterns, café tables, bulbs, meadow flowers, dive rocks, crystals) are baked into single merged meshes (`bakeSet` in world.js); the rest of the extra draw calls are the hill houses' window boxes, balconies and awnings, which reuse the town's chunked instanced sets.

### Bot, CPUs, checks
- Planner bot laps 46.00 / 44.30 / 43.53 s (3-lap average 44.6 s; was 43.68 / 41.98). 6 natural jumps in 3 laps, glide 2.57 s, both rings reachable.
- CPU line re-baked (`node design/bakeline.js`, 2,900 m, drifting 51 % of the lap). 8-kart race (test.js setup): all 7 CPUs finish, 0 hard wall hits, 0 respawns, CPU laps 47.1-48.8 s (were 43-46 s), 12-17 wall scrapes per CPU per race (were 8-12), 718 kart contacts (437). A lone CPU is ~2.5 s a lap off the bot (was 1.1 s), losing most in the sweeper, the tightening turn and the cave. Field (`r45_field.js`): at the bot's pace a rival is in view 25 % of the race (was 11 %); at CPU pace 95 %, 4th; 3 % slower 5th; 7 % slower 8th.
- Wall-riding every corner 7.4 s/lap slower than a clean line (was 5.7); narrowest road 21.7 m = 0.36 s.
- test.js 96/96 with no range changes. stubstart.js: the cave music probe moved from s 1950 to s 2090 (the cave now starts at s 2036). audit.js: 0 drive-through, 0 invisible walls, 0 floor mismatches; camaudit bot: hidden 1/897, clipping 0; the wall- and island-hugging variants show the same 2-7 single-frame grazes as before (town and canal; medL +2 at the cave mouth). spherecheck 0 outside. **check.sh: ALL CHECKS OK.**
- Images: `design/track_lap_contact_r46.jpg` (lap contact sheet, `r45_lapcam.js` + `design/r46_sheet.py`), `design/track_before_after_r46.jpg` (7 matched middle-third frames, coins as yellow spheres, `design/r46_lapcam.js` with COINS=1), `design/track_plan_r46.png` (plan, new over old).

### Notes for game.html (not edited)
- Road-surface sound: the hill zone is now cobbled, but game.html plays the cobble rattle only for prom/town/canal/causeway; adding `z0 === 'hill'` to that list matches the look. The clifftop and headland are stone slabs (currently the quiet asphalt sound).
- No hard-coded lap positions in game.html needed changing (zone names, `marks[1]` and `WORLD.CAVE0` still work).

### Not done here
- The cave interior is still the emptiest stretch (detail 2.6-6.1 at 31.5-33 s): expert fix 5.1 (lighting), not in this brief.
- The coast after the glide is still flat; one clifftop frame (inside the lighthouse turn, looking inland) has almost no sea.

## Round 46b (29 Nov 2026): CPU rivals after the rebuild, integration
- Integration: `game.html` plays the cobble rattle on the hill zone too (the hill street is cobbled now); the test for coins per lap is now 25-60 (44 placed).
- CPU pace after round 46 (bench: the 8 race CPU setups solo, laps 2-3, laps with a wave hit excluded; `scratch/cpubench.js`): old course 43.1 s
  (bot 42.0, gap 1.1 s); new course 47.1 s (bot 43.5-44.3, gap ~3.2 s), 115 wall scrapes. Per-100 m map: the loss is at the line (the bot
  carries a boost across it), the clifftop (the bot tricks off the new crest, CPUs never trick), the headland/cave mouth (CPUs come out of the
  lighthouse turn 6-7 m off their line, start the headland drift from there, slide wide into the cave cutting and then miss the first dash pad)
  and the beach.
- Tried and rejected: no drift start when > 2.5-4.5 m off the line (CPUs are often that far off: drift share halves, laps +1.5-2 s);
  wall sense looking 0.4 s ahead for narrowing road (no gain); releasing the drift when heading for the inside wall (no gain on average).
- Kept: a drifting CPU that wants to turn hard the other way (steer demand < -0.9 against its drift) while more than 3 m off its line lets go
  of the drift; look-ahead x0.8 while drifting. Clean CPU laps 47.1 -> 46.4 s (gap to the bot ~2.5 s), scrapes 115 -> 70, hard hits 0,
  respawns 0. check.sh ALL CHECKS OK (slowest CPU lap in the 8-kart race 48.7 s).
- Open: CPUs never trick off jumps (the bot does: about 0.5 s a lap on the clifftop alone). Adding CPU tricks would close most of the
  remaining gap; it is a behaviour change, so ask the owner first.

## Round 46c (29 Nov 2026): CPU rivals trick off jumps
Owner said yes to CPUs doing tricks off jumps (MK8 CPUs do). `cpuInput` gives a fresh drift-button press in the first 0.25 s of every
jump (the same input the player uses); rival karts in game.html do the player's barrel-roll spin while tricking. One CPU lap: 2 launches +
1 glide, 3 tricks, 3 trick boosts (the bot tricks only once a lap). Bench (8 CPU setups, clean laps): 46.4 -> 44.8 s, gap to the bot ~0.9 s
(1.1 s on the old course before round 46), scrapes 70 -> 84, hard hits 0, respawns 0. New test: CPUs trick off every jump (1.00). check.sh
ALL CHECKS OK (97/97; slowest CPU lap in the 8-kart race 47.8 s).

## Round 47 (29-30 Nov 2026): action-hero cast and racer select
Owner-approved new cast replaces the animal cast (backups: `racers_v1_animals.js`, `game_v10_pre_r47.html`): Haymaker (bobcat kickboxing
champ, the default player), Major Moss (gorilla jungle commando), Nova (cheetah getaway driver), Sarge Dunkley (bulldog street cop), Agent
Fennec (fennec fox secret agent), Bristle (wild boar mercenary leader), Master Thistle (goat kung-fu master), Dusty (bison gunslinger).
All original, no weapons, no quoted movie lines; details, lines and the quality-loop log in RACERS.md.
- `racers.js`: `RACER_INFO` (card data, classes, colours) drives `finish()`; 89-99 meshes and 6.5k-9.6k triangles per racer, scale by
  class (0.92 / 1.0 / 1.1), same userData contract as before (kart, wheels with spin pivots and front flags, driver, head, steer, hands,
  exhausts, colors, name, cls) plus `hero` and `lines`. Exports `buildRacer`, `RACER_IDS`, `RACER_INFO`, `RACER_LINES`, `buildHaymaker`,
  `swapModel`, `swapDriver`.
- Three quality loops (studio views, faces, turnarounds, in-game chase): fixed rabbit-like fennec ears, a beaver-like bulldog, a teddy-bear
  cheetah, main colours hidden from behind (Bristle, Dusty), a punk-mohawk boar crest, a dome light that read as a red blob on Dunkley's
  head from the chase cam, a cookie-like spotted bobcat head, and moved four looks further from known characters (see RACERS.md).
- `game.html`: the player's racer comes from the racer select (default Haymaker); rivals are the other seven in grid order (moss, nova,
  dunkley, fennec, bristle, thistle, dusty; Haymaker takes the player's freed slot). Changing racer frees the old kart and only the rival
  slots that changed, rebuilds flames, wheels, head turn and glider colours; owner GLBs (`CUSTOM_RACERS`, new ids) are kept and follow
  their racer. Minimap: the player's arrow now uses the player's racer colour (Haymaker's gold was dE 9 from the old yellow arrow).
- Racer select: 8 big cards + a live turning 3D preview (own small renderer, each preview built once); taps, pad (d-pad/stick, A, B),
  keys (arrows, Enter, Esc); last pick in localStorage; CHANGE RACER on the title and results; RACE goes through the select on the first
  race only. A short-height media query keeps the title and the 8-row results with two buttons on a 390 px tall landscape phone.
- One-liners through `call()` (new optional class argument; priority 0 allowed): rival passes / bumps / wins ahead of the player, the
  player takes the lead; 7 s apart, no repeat until a racer's other lines are used, never in the countdown or demo, lowest priority with a
  short hold, 1.8 s on screen.
- Tests: stubstart.js drives the select (pick Nova, RACE AS NOVA!) and checks the player, the 7 rivals and the grid, a bump line
  ("MAJOR MOSS: ..." in Moss's green), the 7 s gap, no line in the countdown, lines never covering other callouts (30/30); test.js uses
  the new grid's bump masses in the 8-kart race (slowest CPU lap 48.5 s).
- Images: `design/racer01_haymaker_turnaround.jpg` ... `racer08_dusty_turnaround.jpg`, `design/racers_lineup.jpg`,
  `design/haymaker_chase_r47.jpg`, `design/racer_select_r47.jpg` (headless Chrome page with a stub THREE and the soft-rendered preview,
  `design/selectshot.js`; the sandbox has no web fonts, so it shows the system font).
- Open: the select preview shows built-in racers even when an owner GLB replaces one; not yet tried on the owner's phone.

## Round 48 (30 Nov 2026): Knockout Cove, Haymaker's fight-night track
Owner-approved: Gull Cove becomes **Knockout Cove**, Haymaker's track, dressed for his big fight night. Layout untouched (sim.js,
TRACK_SEGS, racing line, coins, racers not edited: road, heights, walls, collision, pads, hazards and sections are exactly as before).
Backups: `world_v12_pre_r48.js`, `game_v11_pre_r48.html`.

### What changed
- **Name.** Page title "Turbo Loop · Knockout Cove", title screen (KNOCKOUT COVE + "Haymaker's fight night"), results ("Knockout Cove ·
  Fight Night" under the place), HUD (KNOCKOUT COVE / FIGHT NIGHT under the countdown, gone 2.5 s into the race or at the first drift),
  every in-world sign (ring-walk gantry, clifftop KNOCKOUT COVE GP gantry, the name painted on the clifftop, KNOCKOUT COVE BEACH arch,
  tram board "1 KNOCKOUT COVE"; the cave banner is now CHAMPION'S CAVE). Internal ids (zone names, `Gull Rock` comments) unchanged.
- **Sky and light.** Golden-hour sky (gold on the sun side over the sea, rose and violet higher, deep evening blue on the far side, a
  low sun disc, pink and lilac clouds, warm haze fog). Light colour warmed (hemi 0xffece0 / 0x8a6c60 at 0.56, sun 0xffdeb4 at 0.82, was
  0xf2f8ff / 0x9a8a6a 0.58 and 0xfff0d8 0.72; the cave keeps its old inside levels). Sun direction unchanged (same shadows). To keep the
  road readable under warm light: town kerb stones whiter (0xf7f4ee), coin emissive 0x6a4200 -> 0xa66800.
- **Start straight (the first 5 s).** Gold/red bunting with festoon bulbs on every bunting line, zig-zag festoon strings across the
  promenade (lowest bulb ~7.3 m), a KNOCKOUT COVE · FIGHT NIGHT banner gantry 60 m ahead of the grid (banner 7.6-11 m up, marquee bulbs),
  ring ropes (blue/white/red) and padded red/blue corner posts on the crowd barrier, fight-night barrier boards, drop banners and posters
  on the house fronts, the Southpaw Gym (open bays with six punching bags, its name in lights, a GYM blade sign facing the grid), a
  harbour billboard (HAYMAKER · THE CHAMP), spectators on two tiers along the sea wall (some holding up signs), the start grandstand in
  gold and red with GO HAYMAKER! under its roof, flags on the promenade lamps, a giant inflatable boxing glove (about 28 m) on a barge in
  the harbour (it sways), two searchlights on the barge.
- **Start/finish = the ring walk.** Padded ring-corner posts (red corner left, blue right) outside the walls, a black truss with gold trim
  and marquee bulbs, a marquee sign with KNOCKOUT COVE, and the big brass bell hanging under the middle (lip 6.5 m above the road). The
  truss, sign and bell cast no shadow (no dark band over the grid); the posts do. A HAYMAKER · THE CHAMP gantry at s -104 announces the
  line from the causeway.
- **Piazza.** A boxing ring off the road on the left at the far end of the piazza (ring with red/white/blue ropes, corner pads, canvas with
  the champ emblem, KNOCKOUT COVE skirt), a lighting truss with 8 lamps and light cones, a FIGHT NIGHT marquee backdrop, 4-tier bleachers
  and a crowd round three sides. The houses on that side (s 418-496) are "ghosts": built as before then removed, so the town's random
  sequence and every other house stay exactly as they were.
- **Town, canal, hill.** Fight posters (8 original designs: fight cards vs Major Moss, Bristle and Nova, title fight, Southpaw Gym, DING
  DING! ROUND TWO!) and cloth drop banners on house fronts above the parapets; banners on the old-town gate and both canal footbridges;
  the **champion's belt** round the aqueduct over the hill road (red strap on both faces, the gold CHAMPION plate over the crossing, side
  plates); fight-night boards on the hill and cliff walls (FIGHT NIGHT, HAYMAKER, GLOVES UP!, CORNER CAFE, TURBO TYRES, TITLE FIGHT).
- **Clifftop to the beach.** Gold/red/white pennants with bulbs along the sea rail, searchlights over the hill and behind the piazza (4
  sweeping beams in all, additive, fog-free, fading towards the tip), the boardwalk fence as ring ropes (red/white/blue, at heights the
  wall audit scans) with padded red/blue turnbuckle covers, gold/red beach arch, umbrellas, Ferris-wheel bulbs and awnings in the palette.
- **Fight bell.** At GO the GO beep plays as before plus a two-strike ring bell ("ding ding", 0.30 s apart), rendered once in plain JS
  (dome-bell partials 1 / 2.32 / 2.76 / 4.07 / 5.4 / 6.95 on Bb5, the music's key, a detuned twin for shimmer, a 4 ms strike click; 2.2 s,
  peak 0.9) in the music's last render slice, so nothing is computed on the GO frame. Countdown beeps unchanged. Final-lap sting moved
  into the new key (Bb D F Bb).
- **Music: "Knockout Cove"** (original). Funk-brass fight-night strut in **Bb, 124 BPM, 16 bars (31.0 s)**. Bars 1-8 the strut: Bb7 vamp,
  Eb7 answer, F7 lift; brass-section stabs on the and-of-2 and on 4, a trumpet-style lead riff in call and response, funky octave-popping
  bass, kick / snare with ghost notes / 16th hats. Bars 9-16 the title-fight chorus: Eb F Gm Bb, Eb F Bb, four-on-the-floor with claps,
  open hats and crashes, pumping stabs, the lead's hook (drops a third and climbs back by step: G Eb F G, A F G A, then Bb G A Bb up to a
  C6 peak); bar 16 is a stop-time F7 hit with a tom fill back into bar 1. No rising-triad fanfare, no chugging minor riff. Brass = two
  detuned PolyBLEP saws through a two-pole lowpass that opens with the attack, a 25-45 cent scoop, vibrato on long notes, a fall on some
  stabs. Same stems and system as before (R rhythm, C stabs, L lead, H lead an octave up; section mixes, cave lowpass/echo, final-lap
  x1.06, ducking, levels 0.34 race / 0.22 menus); rendered in 32 half-bar slices (rhythm, then brass).
- Tools: `design/r48_contrast.js` (road / kerb / wall luminance and WCAG contrast in chase frames, depth-tested; coins vs road, CIELAB dE),
  `design/r48_music.js` (headless loop render, ebur128 loudness, peaks, seam per section mix), `design/r48_views.js` +
  `design/r48_beforeafter.py` (fixed viewpoints, before/after sheet), `design/r48_menushot.js` (title / countdown HUD / results in headless
  Chrome, 844x390 and 390x844). `design/softrender2.js`: reads the light colours from game.html, `GAME_FILE=` renders another version, and
  now honours each mesh's `castShadow` like three.js (it used to let every opaque material cast, which drew shadows of crowds and of
  non-casting parts on the road; `SHADOW_ALL=1` restores that).

### Measured (before = round 47 files, after = round 48; same tools, same renderer)
| metric | before | after |
|---|---|---|
| road luminance Y, mean of 14 probes (all sections) | 0.354 | 0.358 |
| road : kerb contrast, mean (min) | 1.83 (1.07) | 1.87 (1.08) |
| road : white kerb (80th pct), mean (min) | 2.98 (1.46) | 2.99 (1.49) |
| road : wall contrast, mean (min) | 2.49 (1.57) | 2.83 (1.75) |
| coins vs road beside them: CIELAB dE / luminance ratio | 62.5 / 1.12 | 63.3 / 1.51 |
| middle third, main-pass draw calls / triangles per view (12 race-lap views 13.5-30 s, `r46_drawcost.js`) | 190 / 655k | 199 / 666k (+4.7 % / +1.7 %; round 46 ref 208 / 657k) |
| whole lap, 29 views every 100 m | 189 / 635k | 200 / 651k (+5.8 % / +2.5 %) |
| first 5 s (s 0, 50, 100, 150) | 186 / 572k | 201 / 606k (+8 % / +6 %) |
| busiest view (s 1800, headland looking back over the town) | 381 / 781k | 406 / 836k |
| whole scene (every mesh and instanced set) | 446 / 889k | 470 / 939k |
| detail (luma edge), middle third frames 13.5-30 s, mean (lowest) (`r46_sheet.py`) | 26.7 (19.2) round 46 | 26.1 (18.3) |
- New static parts are merged per region, prints are two atlas meshes for the whole course (lit posters/banners, glowing signs), bulbs
  one baked set per region (octahedra), the new crowds get a bounding sphere round all their fans so they are culled like the static
  chunks (r128 never culls an InstancedMesh by itself; without this they cost +67k triangles in every middle-third view) and a lighter
  fan (~130 triangles). Posters, banners, bulbs, light cones and the belt cast no shadows.
- Music, per section mix (integrated LUFS over 3 loops / sample peak / seam jump), old calypso -> new: town -15.7 / 1.06 / 0.014 ->
  **-15.8 / 0.95 / 0.015**; hills -15.0 / 1.16 -> -15.8 / 0.95; cave -16.9 / 0.97 -> -17.3 / 0.90; glide -15.3 / 0.92 -> -16.4 / 0.68;
  beach -15.4 / 1.11 -> -15.7 / 0.95. Mix targets unchanged (in-game gains not touched); the final gain constant was set so the town mix
  matches the old loop. Render cost: 32 slices, mean 6.7 ms, longest 20-29 ms (the first slices, JIT warm-up), ~215 ms in all (old: 16
  slices, mean 9.3 ms, longest 15-17 ms, ~190 ms). Lead pitches verified by FFT (bars 1, 2, 3, 9-15).
- Checks: test.js 97/97; stubstart 32/32 (2 new: the bell strikes twice on the GO tick 0.3 s apart from a rendered buffer; the course
  name is in the page and shows under the countdown, still up at GO, gone later); audit 0 drive-through, 0 invisible wall runs, 0 floor
  mismatches, camera corridor empty; camaudit identical to before in all six modes (bot hidden 1/897, clipping 0/897; weave 0/5, left
  0/6, right 0/6, medL 0/7, medR 0/6); spherecheck 0 outside (121 chunks). **check.sh: ALL CHECKS OK.**
- Images: `design/knockout_before_after_r48.jpg` (8 viewpoints: grid, start straight, piazza, hill town, clifftop, cave mouth,
  boardwalk, causeway), `design/knockout_lap_contact_r48.jpg` (race lap, a frame every 1.5 s), `design/knockout_menus_r48.jpg` (title,
  countdown HUD, results; phone landscape and portrait). Audio: `design/knockout_start_preview.m4a` (3-2-1 beeps, GO with the two bell
  strikes, then one loop of the theme, game levels, normalised to about -16 LUFS for listening).

### Not done / open
- Not seen or heard on a real device (no WebGL or audio here): the bell, the brass timbre, the bulbs' look and the searchlights at
  phone resolution need the owner's eyes and ears.
- The clifftop frame at 24 s is the lowest-detail frame of the middle third (18.3, target >= 18); the warm sky is softer than the old blue.
- Portrait results table: the times column runs off the right edge on a 390 px wide screen (seen in `knockout_menus_r48.jpg`; the
  table's rows are unchanged this round, so this predates round 48).

## Round 49 (30 Nov 2026): quick wins (cave, road markings, results screen)
Owner-approved quick wins: expert fix 5.1 (light up the cave) and fix 6 (road markings) from `design/expert_track_review_2026-11-29b.md`,
plus the upright-phone results table. Layout, heights, walls, TRACK_SEGS, sim.js, racing line, coins, racers, music and race flow not
edited. Backups: `world_v13_pre_r49.js`, `game_v12_pre_r49.html`.

### What changed
- **Champion's Cave lit like a show (world.js).** 48 lanterns along both walls (one every 6 m on each side, the sides staggered 3 m;
  25 gold, 23 red glass; iron post, glowing glass box with band and corner bars, pyramid cap; posts 0.12 m outside the wall line, heads
  1.5-2.1 m up). A crystal cluster at the foot of the wall opposite every lantern (sea-cave cyan and violet, every third one gold) and
  a second cluster 3.2-4.6 m up the wall leaning out over the verge; crystal clusters at the foot of the rock between the two lanes
  (inside its footprint). Road paint, flat 3.5 cm up with a polygon offset: edge glow strips on both edges striped like the ring ropes
  (2 m gold, 1 m red), red glow strips at the foot of the rock between the lanes, bright dashed centre lines where there is one road
  and a lane line down each lane beside the rock (none under the glide pad or the ledge's dash pad). Lighting is baked into vertex
  colours: each lantern's light on the rock, the road and the verges round it (road strip given more points across, same plane), the
  roof festoons' glow on the vault, the red strips' glow on the foot of the central rock; the rock 1.3-1.35x lighter overall. The
  cave rock (tube, central rock, grotto) now has a drawn sandstone texture (wavy bedding lines, cracks with a lit lip, pits, mica glints;
  2.5 m tiles), multiplied by those colours. Soft light (additive): warm pools on the road under every lantern.
- **The sea window.** On the sea side (right), s 2121.7-2155.7 (just past halfway; it starts where the rock between the lanes ends,
  so the ledge lane sees all of it and the low road its last arches): three 10 m arches cut out of the tube's upper wall with 2 m rock
  pillars; the sill (the wall, 0.9 m high) stays. Behind them a grotto built from the tube's own rows (vault out to 10.6 m past the wall
  line, stone sill cap, textured, lit by baked daylight brighter towards the sea, a ripple of pool light on the vault), a rippling sunlit
  pool (animated in `worldUpdate`), and on the far side a sea arch onto the bay at golden hour (sky, sun and its path on the water,
  headlands, a sailing boat, rock pillars); three sun shafts. Gold crystals along the sill and big gold clusters at the pillars. Gull Rock
  is hollowed under the dome behind it (`terrainH` wraps the old `terrainH0`; visual only, 1.5 m+ inside the dome's edge, never under
  the road). No crystals of the old random set float in the arches (filtered without changing the random sequence).
- **Hill street markings (world.js, one canvas atlas, one mesh, lit like the road, polygon offset, no collision).** White edge lines
  (0.3 m), pale granite gutters with a wet channel (0.8 m) along both edges, a dashed centre line (3 m every 9 m), three big painted
  chevrons on the outside lane before each hairpin (10 m long each so they read as arrowheads from the low camera), three worn or
  re-laid patches and five tar repair seams, placed clear of the chevrons. s 852-1455.
- **Clifftop straight.** Its one road print (s 1552.7) is now a fight-night print: KNOCKOUT COVE in gold with a red outline between two
  boxing gloves, FIGHT NIGHT and two drawn stars, on a dark plate with a gold rim, worn like road paint (8 m along, 20 m across; was
  plain white text 5.5 x 18 m). The old print was mirrored for an approaching driver (`flipU`); the new one reads the right way.
  The clifftop decals now use a polygon offset too.
- **Shadows.** The aqueduct and the bunting already cast real shadows onto the road (castShadow true): left as they were.
- **Results screen (game.html).** `resRows()` builds the rows: lap and best-lap labels span the place and name columns (so "Best lap
  ever" no longer widens the place column), a thin rule above the lap rows; upright phones: text `clamp(14px, 4.7vw, 20px)`, cells
  5-10 px, names left-aligned, table at most 100vw - 16 px. Short landscape: the rule is 1 px with no padding, so the layout keeps
  round 48's position (title top 3 px, buttons ending at 381 px).
- Tools: `design/r49_views.js` + `design/r49_beforeafter.py` (fixed chase views, before/after sheet), `design/r49_detail.py` (the
  round-45/46 detail score for a lap-cam run, cave frames summarised), `design/r49_results.js` (results screen at 390x844, 360x780,
  844x390 in headless Chrome: fit and button sizes measured).

### Measured (before = round 48 files, after = round 49; same tools, same renderer)
| metric | before | after |
|---|---|---|
| cave detail, race-lap contact sheet frames (every 1.5 s, as rounds 46/48): 33.0 s / 34.5 s | 5.4 / 5.9 | **16.7 / 15.3** (target >= 14) |
| cave detail, every 0.25 s inside the cave (12 frames, s 2037-2199), mean (lowest) | 4.8 (2.6) | **15.2 (12.9)**; 10 of 12 >= 14 |
| fixed views: cave entry / middle / sea window / exit | 3.8 / 5.8 / 2.7 / 11.9 | 12.0 / 15.1 / 13.8 / 17.4 |
| fixed views: hill hairpin / hill road / clifftop | 25.4 / 31.1 / 17.6 | 25.4 / 32.3 / 18.4 |
| middle third 13.5-30 s, mean (lowest); whole lap mean | 26.1 (18.3); 27.5 | 26.6 (18.4); 28.4 |
| main-pass draw calls / triangles per view (`r46_drawcost.js`, 116 views every 25 m), whole lap | 198 / 647k | 200 / 657k (+1.0 % / +1.5 %) |
| per section, draw calls / triangles | | prom +0.1 / +0.6 %, town +0.9 / +1.4 %, piazza +1.2 / +2.3 %, canal +0.6 / +1.1 %, hill +1.6 / +1.8 %, cliff +1.9 / +2.1 %, headland +1.3 / +2.2 %, **cave +2.5 / +2.6 %** (164 / 541k -> 168 / 555k), air 0 / +0.5 %, beach 0 / +0.6 %, causeway +0.3 / +1.1 % |
| worst single view | | s 2125 (cave) 132 -> 137 draw calls (+3.8 %), 513k -> 528k (+2.9 %) |
| scene objects | 467 | 473 |
| results table, upright 390 / 360 wide | cells to 430 px (runs off) | fits: cells 53-337 / 49-311 px, text 18 / 17 px |
| results, buttons (RACE AGAIN / CHANGE RACER) | 217x54 / 188x54 (landscape 53 / 50) | the same |
- New cave parts are one merged unlit mesh (lanterns, crystals, paint) plus the grotto rock, the pool, the sea arch and the soft light
  (5 draw calls, all culled outside the cave); the hill markings are one mesh; the clifftop print replaced the old one.
- The two dense cave frames under 14: 33.5 s (13.7: the kart beside the end of the central rock, which fills the left of the frame)
  and 35.0 s (12.9: 7 m from the mouth, half the frame is the outside view).
- With only the lanterns, crystals, strips and window the cave frames scored 5.7-11.2: the walls and road stayed dark flat paint, so
  the lanterns' light is baked onto the rock and road and the rock got its texture (still the cave's colours).

### Checks
- test.js 97/97; stubstart and stublap pass; audit 0 drive-through, 0 invisible wall runs, 0 floor mismatches, camera corridor empty;
  camaudit identical to round 48 in all six modes (bot hidden 1/897, clipping 0/897; weave 0/5, left 0/6, right 0/6, medL 0/7,
  medR 0/6); spherecheck 0 outside (121 chunks). **check.sh: ALL CHECKS OK (SCORE 97/97; AUDIT drive-through hits 0, invisible wall
  runs 0, floor mismatches 0; CAMAUDIT hidden 1/897 frames, clipping 0/897 frames).**
- Images: `design/polish_before_after_r49.jpg` (cave entry, cave middle, sea window, cave exit, hill hairpin, hill road, clifftop),
  `design/results_r49.jpg` (results at 390x844, 360x780 and 844x390, after and round 48).

### Not done / open
- Not seen on a real phone: the mipmapped rock texture will be softer than the soft render (nearest sampling flatters it), the polygon
  offset on the decals, the pool ripple and the additive light.
- The low road sees only the last arch of the sea window (the rock between the lanes hides the rest).

## Round 50 (30 Nov 2026): items
Owner-approved brief: ten original items (at least one per hero), two slots, MK8-style odds and rules (mk8 expert skill section 6), the
race host decides every outcome. Full reference: `ITEMS.md`. Backups: `game_v13_pre_r50.html`, `sim_v15_pre_r50.js`, `build_pre_r50.sh`,
`tools_build_pre_r50.js`, `test_pre_r50.js`, `stubstart_pre_r50.js`, `stublap_pre_r50.js`, `check_pre_r50.sh`.

### What changed
- **`items.js` (new, pure logic, inlined at `/*ITEMS*/`).** `ITEMS.create` / `ITEMS.step(state, karts, track, dt, rng, input)`: boxes,
  roulette, odds, two slots, uses, projectiles (Homing Glove, Title Shot, Tumbleweed), traps (Donut), effects, hits, held shields,
  steals, blasts and the CPUs' button presses, all in plain objects, every fixed 60 Hz tick, seeded RNG (mulberry32) passed in.
  No three.js, DOM or `Math.random`. Coins drop through `coinLose`.
- **`itemart.js` (new, inlined at `/*ITEMART*/`).** Item box (canvas crate: red frame, brass rivets, red star, gold raised fist), Homing Glove
  (red glove, white cuff, gold band, rocket nozzle and fins), Title Shot (the same at 2.4x in gold with a red cuff and badge), Supply Drop
  crate under an orange-and-white parachute, Nitro can, glazed Donut with sprinkles, Tumbleweed (seven tangled stems round a core), Gong in a
  red lacquer frame, shockwave ring, rocket flame, Full Charge aura, Spy Cloak shimmer. Each merged into one vertex-coloured geometry;
  game.html draws each type as one InstancedMesh (12 pools, frustum culling off, no shadows). HUD icons drawn on canvas.
- **`game.html`.** The host: `itemTick` after the karts, rivals and coins; `itemEvent` (sounds, callouts, confetti and puffs from the
  existing particle pools, rumble, coin HUD, slow-mo flash); `drawItems` (pooled, nothing created per frame); two slots top-left under the
  place (`#islots`); ITEM button (`#bItem`, 74 px, right 150 / bottom 120); X key; gamepad L / ZL / LB / LT now fire items (they used to
  drift as well; R / ZR drift); item spins turn the kart three times and end facing forward (`k.spinDur`); invincible karts flash; cloaked
  karts go translucent (shared translucent rival materials; translucent copies of the player's own made once); glove / Title Shot warnings
  (rising beeps, GLOVE INCOMING! / TITLE SHOT ON YOU!); `#flash` overlay; title-screen control text (X item, L / ZL item, tap ITEM).
- **`sim.js`.** `bumpKarts` skips a cloaked kart (`k.ghost`). Nothing else.
- **Builds.** `/*ITEMS*/` and `/*ITEMART*/` in `build.sh` and `tools/build.js` (PARTS).
- **Box rows** (s 253 / 803 / 1595 / 2455, 29 boxes, a box every ~3 m across the road): straights before corners, after landings, no drift
  entries. The first row is reached 4.3 s after GO with a rocket start, 5.2 s without (from the back of the grid).

### Tuning decisions made while measuring (not in the brief; flagged for the owner)
- Box spacing 3.5 m -> 3.0 m (a solo CPU line missed 13 of 84 row passes at 3.5 m, 5 at 3.0 m).
- Odds rows re-weighted once from my first draft: some Nitro and Tumbleweed weight moved to Homing Glove and Donut in the front, middle and
  back rows (Nitro never hits; a Donut hits ~0.7 times per use, a Tumbleweed ~0.2). "Who mostly gets it" unchanged.
- CPU fallbacks: a Homing Glove held 10 s fires at a target up to 200 m ahead (still catchable in its 7 s life); a Gong held 10 s fires with
  1 kart in range; a Tumbleweed waits up to 2.5 s for someone ahead in line before rolling it anyway.
- Anti-sandbag does not count a kart that is spinning, invincible, just off a wall or in the first 6 s as "slowing hard" or "stopped".
- A kart that is down (spinning / flashing) breaks a projectile harmlessly and rolls over a donut; Full Charge breaks both.
- Supply Drop fills every **empty** slot (two rolls when the other slot is empty; if you still hold something in slot 2 it moves up and
  only one roll is added).
- Spy Cloak only steals if you have a free slot; the stolen item is ready at once (no roulette).
- Extra top callouts: BLOCKED!, ITEM STOLEN!, TITLE SHOT ON YOU! (besides the brief's lines and GLOVE INCOMING!).
- Rival item uses make their sound when within 45 m; only the Title Shot shows a callout for a rival's use.

### Measured (same tools before and after)
| measure | before (items off) | after (items on) |
|---|---|---|
| rival in view (4-70 m ahead), fast player (planner bot), 20 seeds | 12.2 % (round 45 script, one run: 15 %) | **30.0 %** |
| ...by lap | 36 / 0 / 0 % | 55 / 22 / 11 % |
| longest stretch alone, fast player | 106 s | 68 s |
| fast player wins | 20 / 20 | 16 / 20 |
| rival in view, CPU-pace player | 69.2 % | 61.2 % |
| hits per racer per race (fast / CPU-pace player) | 0 | 2.36 / 2.63 |
| Title Shots per race | 0 | 0.05 (1 in 40 races, max 1) |
| stuck karts / respawns / unfinished | 0 / 0 / 0 | 0 / 0 / 0 |
| item draw calls per frame over a 3-lap race (stub) | 0 | mean 3.0, p99 6, max 7 (of 12 types) |
| main-pass draw calls per view at the box rows, world only (`r46_drawcost.js`) | 144-287, mean 199 | unchanged (items are in game.html, not the world) |
| THREE objects created per frame (stub demo) | 1.67 | 1.75, all from pre-existing render code (boost-flame colour lerps run more with Nitro); none from item code |
- Items add one draw call per item type in use. On a typical race view of ~320 calls (~200 world + ~95 your racer + 6-9 per rival in
  view): +0.9 % on average, +1.9 % at the 99th percentile (6), +2.2 % at the busiest frame (7). Against the world alone at the emptiest
  row view (144 calls, racers not counted) the busiest frame would be +4.9 %.
- Title Shots are rare by design: the 724-1711 m band (MK8's 5,500-13,000 units by the skill's ratio method) is ~12-28 s behind; with the
  formation governor most races never open it. The owner will mostly see it after falling well behind.
- At equal pace the field spreads a little with items (69 -> 61 %): hits cost ~3 s each and land unevenly.

### Checks
- test.js 147/147 (50 new: odds table rules, early lock, one Title Shot at a time, Title Shot band and rarity, per-row strong cap,
  anti-sandbag at a real box (slowed, stopped, reversing, same box), two slots and the roulette, full slots, Supply Drop, Nitro, Triple
  Nitro, Homing Glove hit and timings, coins, Title Shot and its neighbour, Gong radius, Gong vs Title Shot, Donut, Tumbleweed bounce /
  time-out / hit, held Donut and Tumbleweed blocks, Spy Cloak steal / Nitro / pass-through / 4 s / glove immunity, Full Charge speed /
  immunity / 6 s / grass / ram, an 8-kart 3-lap race with items x4).
- stubstart 37/37 (5 new: slots shown and box rows built; tapping the ITEM button fires a Nitro with "Punch it!" at the top in the racer's
  colour; holding ITEM trails a Donut and releasing drops it behind; gamepad L fires and no longer drifts, X fires; #demo 45 s with items).
- audit (0 / 0 / 0) and camaudit (hidden 1/897, clipping 0/897) unchanged: items are not walls or floors.
- Images: `design/items_r50.jpg` (phone HUD landscape and upright, box row, every model / effect, icons), `design/items_race_r50.jpg`
  (11 chase views of items in action with 2x insets; the Title Shot landing with the slow-mo flash).

### Not done / open
- Not seen, heard or felt on a real phone (no WebGL or audio here): the stabs, the flash, the button reach, the frame rate.
- `/home/claude/export_repo.sh` was not read or changed: if it copies a fixed file list, it needs `items.js` and `itemart.js`.

## Round 51 (30 Nov 2026): kart and driver animations
Owner-approved brief: karts and drivers much more animated, "lively but tidier, like MK8", for the player and all 7 rivals; mid-round the
owner widened it to "animated like Crash Team Racing and Mario Kart 8 and 9" (`design/anim_reference_r51.md`: a step more cartoony kart
motion, faces, race reactions, two tricks per hero, secondary motion, podium moment), and the producer asked for everything to be generic
and data-driven because the racers become dinosaurs next round. Full reference and the builder contract: RACERS.md "Animations".
Backups: `game_v14_pre_r51.html`, `racers_v2_pre_r51.js`.

### What changed
- **`racers.js`.** Kit: two-segment arms (upper-arm, forearm with a merged elbow ball, hand) in the driver's `hands` group, posed by
  two-bone IK every frame (rest pose on the wheel at build); eyes made of brow / lid / pupil groups; mouths in groups; `K.dangle`, `K.tag`
  (hat, tie), `K.prop`. Builders: Dunkley's donut and Nova's two-finger props, Fennec's bow tie group, Dusty's mouth group, hats tagged
  (Moss, Dunkley, Dusty), ears as dangles (Haymaker, Nova, Fennec, Bristle). New: `RACER_POSES` (per-hero tricks x2 and signature
  moves, generic joint targets), `RACER_ANIM` (the engine), `skinDriver` (rivals).
- **`game.html`.** The old squash / lean / suspension / driver code replaced by `RACER_ANIM.step` + `apply` for the player and every
  rival; sim and item events fed in (`event`, `celebrate` on an item hit by that racer, including a Title Shot that spins someone);
  `animTick` once per sim tick (places, close passes -> glare / grin / podium celebration, Homing Glove / Title Shot threats -> dread,
  karts beside / behind); exhaust puffs on revs from each racer's own pipes (no allocation); dizzy stars (one InstancedMesh, 24 stars,
  only while someone is dizzy); rivals: driver skinned (`RIVAL_MAT.litS/flatS`, `skinning: true` as r128 needs, cloak variants), kart
  motion on the root; results: the camera swings (0.9 s) to a front three-quarter view of the player's kart (landscape 5.4 m ahead, 3.2 m
  right, 1.75 m up, fov 34, hero on the left; upright 8.0 / 4.7 / 2.6 m, fov 44, hero at the top), the results panel moved beside / below
  the hero (`#resBox`), and the player now brakes to a stop on the results instead of reversing at up to 7 m/s (menu input only).
- **Kept:** the trick barrel roll, the item spin (three turns), the glider, the side look at a kart beside, the race camera (it follows
  the sim's position and travel line; nothing animated is a parent of it).

### Amplitudes and timings (caps raised a little towards Mario Kart World on the owner's ask)
| | value |
|---|---|
| hop | crouch 13 % in frames 1-2 (0.045 s), stretch +16 % by 0.1 s, spring 3.4 Hz / 0.32 |
| landing splat | 7 % + 1.1 % per m/s of fall (hop 10 %, 12 m/s jump 17 %), ~5 % rebound, settled 0.4 s |
| squash / stretch cap | 22 % (was 12 % stretch, 5 % squash) |
| suspension | 2.1 Hz / 0.45 height, 2.4 Hz / 0.5 pitch, settles 0.4-0.6 s; per-wheel travel up to 10 cm (the body drops onto the outside wheels in a drift; 6 cm droop in the air) |
| drift lean | 11-13 deg to the outside (cap 14; was 2.9), rear swings out 4 deg; grip 4.5 deg (cap 5; was 1.7) |
| pitch | +3 deg hard acceleration, -3 deg braking, wheelie 7.5 deg for the first 0.3 s of any boost (cap 8), air: jump arc x0.8 + 5 deg tuck before landing (cap 15) |
| countdown | shudder 0.35 + 0.2 deg at 23 / 31 Hz; revving rocks 2.6 deg at 5.2 Hz within 0.4 s; a puff every 0.27 s of revving |
| driver | lean into corners 12 deg (cap 15), head counter-tilt 35 %; glance back 105 deg for 0.8 s (a kart within 12 m behind, 4.5 s apart) |
| hit | flail 0.6 s, dizzy 1.0 s with 3 orbiting stars, body wobble 3 Hz ~4-7 deg |
| celebration | 0.8 s signature move, at most one every 4 s; reactions (dread, glare, grin, flinch) at most one every 3 s, none in the first 3 s |
| results | signature loop 0.8 s + 0.45 s rest (1st-3rd) or slump with a 0.4 Hz sigh (4th+) |

### Measured
| | before | after |
|---|---|---|
| draw calls, player's racer (unmerged) | 89-99, mean 94.9 | 91-101, mean 96.9 (+2: forearms); +1 while Dunkley's donut or Nova's fingers show |
| draw calls per rival (merged) | 8-9, mean 8.5 | 7-8, mean 7.5 (driver + hands -> one skinned mesh per material) |
| dizzy stars | - | 1 instanced draw call while any racer is dizzy, 0 otherwise |
| a normal race view (~200 world + player + ~3 rivals in view, ~320) | | -1 (-0.3 %); at the grid with all 7 rivals in view -5; worst case (no rival in view, a prop and stars) +4 (+1.3 %) |
| THREE objects created per frame, stub game loop (`design/r51_perf.js`) | demo 1.80, race start 1.00 | demo 1.72, race start 1.00 (the rev puff no longer makes a Color; the animation allocates nothing per frame) |
| bones per rival driver | - | 18-21 |
| skinned rival vs unmerged racer, trick pose, all 8 (143k vertices) | - | worst 0.1 mm or less |
- Not measurable here: frame time on a phone (no WebGL in the sandbox). Per frame the engine does a few hundred multiplies per racer plus
  the IK (two arms) and the face; it runs for all 8 racers, the pose is written only for rivals within 260 m.

### Checks
- test.js 205/205 (58 new in `test_anim.js`: hop crouch then stretch, splat by fall speed, rebound and settle, suspension settle, wheelie,
  brake dip, accel lift, drift and grip lean, per-wheel travel, air pitch and tuck, countdown shudder / rocking / puffs / effort face,
  hit flail -> dizzy -> stars -> back, wall flinch, celebration rationing, two tricks alternating with the second facing the camera for all
  8, 8 different tricks and signature moves, podium loop and slump for all 8, props, every face state changes the parts, missing parts
  skipped, dread / glare / grin and the 3 s rationing, smug boost face, dangles lag and settle, caps under a 60 s fuzz (scale 22 %, roll
  14 deg, ground pitch 8 deg, air 15 deg), a custom GLB stub (kart motion, head bone, hidden built-in driver left alone), the skinned
  rival matches the unmerged racer).
- stubstart 44/44 (7 new: countdown shudder, rev rocking and puffs for the player and the CPUs; the rocket start's wheelie; all 7 rivals
  animate; a staged close pass: the player glares, the rival grins; a Homing Glove: dread, then flail, dizzy and 3 stars, the thrower
  celebrates; results: podium camera, signature or slump, no reversing; #demo 45 s with rivals tricking and getting hit, no errors).
- audit 0 / 0 / 0, camaudit unchanged (hidden 1/897, clipping 0/897), spherecheck 0 outside. **check.sh: ALL CHECKS OK (SCORE 205/205;
  AUDIT drive-through hits 0, invisible wall runs 0, floor mismatches 0; CAMAUDIT hidden 1/897 frames, clipping 0/897 frames).**
- Images: `design/anim_kart_r51.jpg` (hop, drift lean, boost wheelie, brake dip, countdown, air: chase-cam size + side or 3/4 view, real
  sim except the scripted jump), `design/anim_heroes_r51.jpg` (8 heroes: both tricks, signature x2, flail, dizzy, slump),
  `design/anim_results_r51.jpg` (results at 844x390, 390x844, 360x780: table fits, text 15 / 18 / 16 px, buttons 217x53 / 188x50 or more).
  Clips (silent, soft render): `design/anim_hop_drift_r51.mp4` (9 s, real time), `design/anim_heroes_r51.mp4` (10 s, each signature move).

### Decisions made while building (for the owner)
- Grip-turn body lean goes to the outside (suspension roll, as MK8's karts), while the driver leans into the corner.
- The air pitch moved from the kart root to the body (still follows the arc) with a ground guard: the 5 deg tuck can never put the nose
  into the road, and on touchdown the kart lands flat with the splat (the first version dipped the nose into the road for a few frames).
- Results: the player's kart now brakes to a stop instead of reversing (it reversed at up to 7 m/s behind the old results panel).
- Rivals' steering wheels do not turn (they stay merged in the body; the hands still move as if turning it, and from behind the driver
  hides the wheel). Skinning is the cheap route the brief allowed: one skinned mesh per material per rival, fewer draw calls than before.
- Thistle's two tricks, Fennec's earpiece touch, Dunkley's "whoa" palms and the camera-facing pose for every hero are my picks; the
  slump uses an extra "sad" face state (not in the producer's list).
- Faces are built into the kit (`K.eyes`), so all 8 current racers got face parts at no mesh cost (lids on 7, mouths on 6).

### Not done / open
- Not seen on a real device: the skinned rival drivers (three.js r128 skinning with groups as bones, verified only by the maths check and
  the stub; `?noskin` falls back), the frame rate with 8 animated racers, how the faces read at phone size.
- The racer select preview still shows the rest pose (no idle animation there).
- `/home/claude/export_repo.sh` was not read or changed: no new file is inlined into the game this round (`test_anim.js` and the
  design tools are dev-only).

## Round 51b (30 Nov 2026): first run on the REAL engine (producer check)
- three.js r128 can be fetched here after all: `git clone --depth 1 --branch r128 --filter=blob:none --sparse https://github.com/mrdoob/three.js`
  then `git sparse-checkout set build examples/js/loaders` (kept in /home/claude/vendor/three128; 603 KB three.min.js + GLTFLoader).
- New tool `design/realgl.js`: the built game in headless Chrome (Playwright, software WebGL) with the real three.js routed in for the CDN
  URLs. `node design/realgl.js <outPrefix> <seconds> <hash>`; env `EVAL` runs a step first. Exit code 1 on any page or console error.
- Results on the round 51 build: `#demo` 14 s, 0 page errors, 7 rivals racing with the new skinned drivers, items and prize boxes drawn,
  drift lean visible; racer swap to Nova + racer select screen with the live preview, 0 errors. Software rendering runs at 4-11 fps, so
  it proves "it runs and draws correctly", not phone frame rate.
- From now on every round runs `node design/realgl.js` and looks at its screenshots before reporting. This replaces "never seen in WebGL".
- Noticed: the title screen's idle attract demo turns the debug overlay on (setDemo sets DEBUG = true), so the debug text shows faintly
  behind the title and select panels after the demo has started. Cosmetic; fix in the next round.

## Round 52 (30 Nov - 1 Dec 2026): dinosaur cast
Owner-approved brief: the 8 racers become dinosaurs ("do a really good job with the character designs"); heroes, karts, colours,
classes, grid logic, items and track unchanged; bodies, names and ids change. Full reference (cast table, budgets, one-liners, the
five quality loops, the builder contract): RACERS.md. Backups: `racers_v3_pre_r52.js`, `game_v15_pre_r52.html`, `world_v14_pre_r52.js`
(+ `stubstart_pre_r52.js`, `test_pre_r52.js`, `test_anim_pre_r52.js`). Nothing published; the website stays on round 49.

### What changed
- **`racers.js`** (rewritten cast, same engine): `jawbreaker` (T-rex), `ridge` (stegosaurus), `clutch` (velociraptor), `noggin`
  (pachycephalosaurus), `talon` (troodon), `bulwark` (ankylosaurus), `reed` (parasaurolophus), `tex` (triceratops). New kit geometry:
  `K.loft` (smooth bodies from cross-sections: torsos, necks, tails, skulls, jaws, the crest, horns), `K.slab` (bevelled plates:
  stegosaurus plates, feathers, coat and headband tails, stars), shared anatomy in `dinoParts` (torso, neck, three-segment tail, teeth,
  mouth interior, feathers, plates, spines) and `dinoSeat` (a seat with a tail slot down its back, or a low bench the tail goes over).
  Exports now include `buildJawbreaker`, `OLD_RACER_IDS`, `racerId`. `buildRacer('haymaker')` etc. still build the right dinosaur.
- **Animation engine additions (all optional parts, old racers and custom GLBs unaffected):** `face.jaw` (opens per face state, plus a
  new pose channel `jaw` for roars), `face.corners` (mouth corners: smile / frown / smirk), cap eyelids that turn down over the eye
  (`rot`), a pupil that stays on the eye's surface when it shrinks, `rig.hips` (undoes the torso's twist and bow so the tail and coat
  tails stay with the seat), dangle options (`ax: 'y'` for backward-pointing parts, `sz`, `vs`), arm length `len`. Face states have a
  10th value (jaw), poses a 20th channel.
- **Poses** refitted (RACERS.md): Jawbreaker's tiny-arm jabs, Ridge's salute (was a chest beat), Bulwark's rear-up roar with the jaw
  fully open, Tex's hat tip that really reaches the brim, Reed's bow, Talon's bow tie, Noggin's donut wave, Clutch's two-finger salute.
- **`game.html`:** default racer and grid (ridge, clutch, noggin, talon, bulwark, reed, tex; Jawbreaker takes the freed slot), the
  title's sub-line ("Jawbreaker's fight night"), `CUSTOM_RACERS` comments and loader (old ids accepted), a saved pick under an old
  animal id loads as its dinosaur and is re-saved; **the demo no longer turns the debug overlay on** (`#debug` still shows it): the
  round 51b cosmetic bug. The select cards read the species from `RACER_INFO.animal` unchanged.
- **`world.js`** (text and textures only): every "HAYMAKER" print reads "JAWBREAKER" (posters, the street banner "JAWBREAKER · THE
  CHAMP", the crowd banner "GO JAWBREAKER!", the billboard, the roofline drop banner, the trackside boards and brand boards), the
  fight cards read "JAWBREAKER VS MAJOR RIDGE / BULWARK / CLUTCH", and the champ silhouette in the atlas is a T-rex in profile with an
  open toothy jaw, a headband with flying tails, back spines and two big gloves on tiny arms (posters, flag, belt plate, ring canvas,
  billboard). No geometry, colours or layout changed. Check tool: `node design/r52_atlas.js out.png` dumps the print atlas.
- **Icons:** `tools/site/icons/*` remade from a real-engine render of Jawbreaker on sea blue #3ec6ea (`design/icon_jawbreaker_r52.png`,
  made by `node design/glstudio.js` with `floor: false`, then the skill's `make_icons.py --src ... --bg '#3ec6ea'`).
- **New tools:** `design/glstudio.js` (racer studio on the real engine: review / turnaround / faces / poses / line-up / behind
  sheets, stats, clip), `design/r52_sheets.py` (all the sheets), `design/r52_realshots.js` (the game itself: every racer on the grid,
  select at two sizes, demo, a race, the results), `design/r52_chase.js` (soft-render chase views), `design/r52_atlas.js`.

### Measured
| | round 51 (animals) | round 52 (dinosaurs) |
|---|---|---|
| draw calls, player's racer (unmerged) | 91-101, mean 96.9 | **69-89, mean 77.5** (+1 or +2 while Clutch's fingers or Noggin's donut show) |
| meshes per racer | 91-101 | 69-90 |
| triangles per racer | 6.5k-9.6k | 8.5k-10.1k (jawbreaker 9,529, ridge 9,564, clutch 8,840, noggin 9,872, talon 8,906, bulwark 9,794, reed 8,540, tex 10,054) |
| draw calls per rival (merged body + wheels + skinned driver) | 7-8, mean 7.5 | 7-8, mean 7.5 (ridge, clutch, noggin, talon 8; jawbreaker, bulwark, reed, tex 7), counted in the real engine |
| bones per rival driver | 18-21 | 26-35 (limit 48): tails, feathers, jaw, mouth corners, hips |
| skinned rival vs unmerged racer, trick pose, all 8 (179,925 vertices) | 0.1 mm or less | 0.1 mm or less |
- The fewer draw calls come from `compact()` at the end of `K.finish`: sibling meshes that share a material inside one group become
  one mesh. Triangles went up about 10 % (smooth lofted bodies and 16-segment heads); still inside the 7-12k budget.
- Not measurable here: frame time on a phone. Software WebGL ran the game at a few frames a second, as in round 51b.

### Real-engine test (three.js r128, headless Chrome, `node design/realgl.js`)
- `node design/realgl.js <prefix> 14 '#demo'`: **0 errors**, race running, 7 rivals moving, posters and boards read JAWBREAKER.
- With `EVAL` (swap to Clutch, open the racer select, highlight Bulwark): **0 errors**; rivals ridge, jawbreaker, noggin, talon,
  bulwark, reed, tex; each rival 7-8 meshes of which 2 skinned; debug overlay off on the title, the select and in the demo.
- `node design/r52_realshots.js`: **0 errors** over the title, all 8 racers set as the player and started, a race as Tex, the results
  podium (Tex tips his hat), the select at 844x390 and 390x844 (cards 181 x 118 px, RACE button 54 px high), and the demo.

### Checks
- test.js **223/223** (was 205; 18 new in `test_anim.js`: the jaw opens by state, mouth corners, cap lids and blinks, Bulwark's roar opens
  the jaw fully, feathers and tails lag and settle, the tail swings about its own up axis, all 8 have a tail on the hips and the hips
  cancel the twist in the camera-facing trick, ids and order, every old id maps to its dinosaur, unknown ids fall back, meshes /
  triangles / bones within budget, 8 names and colours, 4-5 lines each, no line over 40 characters or naming an old animal).
- stubstart **47/47, five runs in a row** (was 44; 3 new: an old saved id loads as its dinosaur and is re-saved; an unknown saved id
  falls back to Jawbreaker; the demo does not turn the debug overlay on while `#debug` still does). Tests that count item uses read
  the player's own counter only, as before.
- audit 0 / 0 / 0, camaudit unchanged (hidden 1/897, clipping 0/897), spherecheck 0 outside.
  **check.sh: ALL CHECKS OK (SCORE 223/223; AUDIT drive-through hits 0, invisible wall runs 0, floor mismatches 0; CAMAUDIT hidden
  1/897 frames, clipping 0/897 frames).**
- Images: `design/racer01_jawbreaker_turnaround.jpg` ... `design/racer08_tex_turnaround.jpg`, `design/racers_lineup.jpg`,
  `design/dino_faces_r52.jpg`, `design/dino_chase_r52.jpg`, `design/racer_select_r52.jpg`, `design/dino_realgl_r52.jpg`; clip
  `design/anim_heroes_r52.mp4` (12 s, real engine). The eight animal turnaround images were deleted.

### Decisions made while building (for the owner)
- **Skin colours.** Each dinosaur's hide is a lighter or warmer relative of its kart's main colour so driver and kart separate:
  Jawbreaker orange-gold with darker stripes on the gold Southpaw; Ridge leaf green; Clutch pink; Noggin sky blue; Talon violet; Bulwark
  orange with grey armour; Reed vermilion; Tex turquoise.
- **Two racers sit hunched** (Ridge, Bulwark): it is the only way their backs (plates, armour) show to the chase camera and the front.
- **Seats changed** so tails fit: a slot down the seat back (Jawbreaker, Clutch, Noggin, Talon, Reed) or a low bench the tail goes over
  (Ridge, Bulwark, Tex). Kart identities kept; small moves: Ridge's roll bar became a low rack bar behind the jerrycans and his swamp
  exhaust moved outboard; Noggin's dome light sits beside the tail on the trunk; Clutch has twin blowers either side of the tail; Reed's
  wing posts are taller and wider so the tail passes under the wing; Tex's tumbleweed rides on a rack behind the tailgate; Bulwark's
  engine box is lower.
- **Ridge's signature move is a salute** (the gorilla's chest beat no longer fitted); Jawbreaker's is jab, jab, gloves up.
- **Noggin's star** (kart doors and shirt) is a plain five-point star; the old door badge discs are gone. His shirt is uniform blue with
  navy collar and epaulettes.
- **Talon wears a black bow tie** on a white shirt (the fox's was violet) and has tuxedo tails with violet lining.
- **Tex's neck is short** so his hand reaches the hat brim; **Clutch, Ridge, Noggin and Tex have longer arms** than the reach to the
  wheel (elbows bend more at rest).
- **One-liners:** 9 lines replaced (listed in RACERS.md); the 8 owner-approved first lines are unchanged.
- **Old ids keep working** everywhere an id is read (saved pick, `CUSTOM_RACERS`, `buildRacer`), so nothing saved on the owner's phone breaks.
- **Bulwark vs the famous turtle king:** no horns, no shell, no hair; flat bands, side spikes only, a duck-like beak. Flagged in case
  the owner still sees a likeness in orange + spikes; the cheapest further step would be rounding the side spikes into knobs.

### Not met / open
- **No concept art for Master Reed and Tri-Horn Tex:** the free Z-Image Turbo quota was refused on 30 Nov and again on 1 Dec ("ZeroGPU
  quota exceeded"); nothing was paid for. They were designed from the table.
- **Jawbreaker's gloved arms are hidden from directly behind** by his body (they show in drifts, tricks and moves); from behind he
  reads by the headband tails, the striped tail and the ring ropes.
- **Clutch's jacket is black on a black kart:** from the front her body is dark against the cockpit; the pink head, crest and tail carry her.
- **Bulwark's club and Reed's crest reach beyond the kart** (0.5 m behind, 1 m above the head); they are visual only (no collision) and
  can poke through a kart that is touching.
- Not seen on a real phone: frame rate, how the faces read at phone size, the skinned rival drivers with 26-35 bones.
- The racer select preview still shows the rest pose, and still the built-in racer when an owner GLB replaces one.
- `ITEMS.md` and the round 50 / 51 dev tools (`design/r50_items.js`, `design/r51_sheet.py`) still use the animal names in text; the
  game's item code does not name racers. Left for round 53 (items) as the brief said not to touch items.
- `/home/claude/export_repo.sh` was not read or changed: no new file is inlined into the game; the icon files in `tools/site/icons`
  changed.

## Round 53 (1 Dec 2026): dinosaur items
Owner-approved brief: the ten items and the prize boxes re-skinned as dinosaur items ("all the weapons more dinosaur inspired"). **Rules,
numbers, odds, timings and CPU behaviour exactly as round 50**; only the look, names, sounds, callouts, icons and docs change. Full
reference: `ITEMS.md`. Backups: `items_v1_pre_r53.js`, `itemart_v1_pre_r53.js`, `game_v16_pre_r53.html` (+ `test_pre_r53.js`,
`stubstart_pre_r53.js`, `ITEMS_pre_r53.md`). Nothing published; the website stays on round 49.

### Names and callouts (all at the top, in the player's racer colour unless noted)
| id (unchanged) | Was | Now | Hero | Callout |
|---|---|---|---|---|
| `glove` | Homing Glove | **Ptero-Punch** | Jawbreaker | Special delivery! (for the target, red: PTERO-PUNCH INCOMING!) |
| `title` | Title Shot | **Meteor** | Jawbreaker | METEOR INCOMING! (orange, shown to everyone; for the target, red: METEOR ON YOU!) |
| `supply` | Supply Drop | **Nest Drop** | Major Ridge | Egg-cellent! |
| `nitro` / `nitro3` | Nitro / Triple Nitro | **Lava Nitro / Triple Lava Nitro** | Clutch | Hot stuff, coming through! |
| `donut` | Donut | **Tar Pit** | Sarge Noggin | Sticky situation! |
| `cloak` | Spy Cloak | **Camo Scales** | Agent Talon | Gone to ground. |
| `charge` | Full Charge | **Stampede** | Bulwark | STAMPEDE! |
| `gong` | Gong Blast | **Crest Call** | Master Reed | HOOOONK! |
| `tumble` | Tumbleweed | **Boulder** | Tri-Horn Tex | Rock and roll! |
| boxes | prize boxes | **prize eggs** | all | - |
Kept: BLOCKED!, ITEM STOLEN!. **Internal ids were not renamed** (names and art are mapped by id); the state, event and odds-row names are
round 50's too. Only `ITEMS.INFO` changed in `items.js` (names, heroes as dinosaur ids, lines, a new `warn` text for the two warnings).

### What changed
- **`itemart.js` (rewritten).** Every model is built from plain triangle lists in the file itself (spheres, cones, icospheres, tubes, thin
  plates, low domes; smooth normals with a 50 degree crease) and merged into one vertex-coloured geometry per type, so it needs nothing
  from three.js but BufferGeometry and materials. Models: prize egg (gold shell, 13 red and amber speckles standing proud, in a twig nest
  with two leaves), pterodactyl body (teal, cream belly, long orange crest and beak, determined brows, red boxing gloves with white cuffs
  and gold bands), one wing (drawn twice: the right wing is the left one turned half a turn, so both flap with one draw call), Meteor
  (lumpy rock, hot nose, nine flame tongues, drawn unlit so it glows), Tar Pit (violet rim, glossy black mound, bubbles, two bones), tar
  barrel, Boulder (flat-shaded stone, an ammonite spiral on each side), Nest Drop (speckled egg, harness, leaf-green and cream parachute
  with an inside), lava canister (carved stone, lava over the top), ring, Stampede skull (cranium with dark sockets, snout, nose horn, two
  long horns, swept streaks, zigzag ground lines), leaf. `camoMaterial(m)` writes the leafy camouflage into a material's shader (three
  greens in patches plus pale fern flecks, from the model's own coordinates: no texture, no UVs). Ten new HUD icons.
- **`game.html`.** `drawItems` redrawn for the new types: eggs stand on the road and rock (a lean that leaves the nest flat), pop back with
  a bounce, and only rows within 220 m are drawn; the pterodactyl flaps (body + two wing instances), is drawn 0.45 m above its flight
  line at x1.3 so it shows over the karts, and after a bop, a block or a burst it **flies off** up and away (a 0.9 s visual, pool of 4);
  the Meteor rolls its flame tail in flight, noses down over the leader and drops; Nest Drop has a dark pterodactyl flying over (only for
  drops within 150 m) and the egg cracks with shell bits just before the slots fill; Lava Nitro turns the boost flames, exhaust glow and
  sparks lava orange-red for that boost and adds embers; the Tar Pit swells slowly, a held one is a wobbling barrel; Camo Scales swaps in
  camouflaged see-through materials (opacity 0.5, shimmering) and six leaves swirl; Stampede's skull nods and shakes, dust at the wheels;
  Crest Call is three staggered sound rings (the outer one to 12 m); the Boulder rolls on a tilted axle so the fossil sweeps into view.
  `itemEvent`: shell bits on an egg pickup, tar splats, rock crumbs, dust ring and embers on the Meteor's landing, callouts from
  `ITEMS.INFO`. Sounds: see below. Title text: "hold it to keep a tar barrel or boulder behind you".
- **Results screen (the cosmetic bug).** `showResults(on)`: while the panel is up `body.res` hides every race HUD element (place, lap,
  time, coins, speed, minimap, course name, slots, callout, pause and touch buttons), the callout on screen is cleared and later ones are
  dropped. The old "1st PLACE!" callout (it fired exactly as the panel appeared) is gone: the panel's heading says it. CHANGE RACER and
  back keeps it hidden; RACE AGAIN brings the HUD back. Checked on the real engine at 844x390, 390x844 and 360x780: 0 HUD elements
  visible, table fits, buttons 217x53 / 188x50 or more and tappable (the test taps RACE AGAIN).
- **Callouts on an upright phone.** New CSS for portrait only: the callout sits between the place and the pause button (100 px in from
  each side) at 6vw (23 px on a 390 px phone), so the longer lines wrap there (2-3 lines) instead of running over the place. Landscape
  is unchanged (34 px, one line: the longest is 455 px wide on an 844 px screen with the fallback font).
- **Old tools.** `design/r50_items.js`, `r50_sheet.py`, `r50_hudshot.js`, `r51_sheet.py`: racer names in text updated to the dinosaur cast,
  marked as round 50 / 51 tools; `r50_items.js` reads `itemart_v1_pre_r53.js` so it still draws round 50's sheet. `r50_race.js` gained an
  optional per-tick hook (`opts.tick`) for the draw-call count; its output is unchanged.
- **New tools.** `design/r53_studio.js` (item studio on the real engine: every model, turnarounds, icons at slot sizes),
  `design/r53_shots.js` (the real game with a frozen clock: staged item scenes, HUD, results, clip frames, draw calls),
  `design/r53_sheet.py`, `design/r53_sfx.js`, `design/r53_calls.js`, `design/r53_perf.js`. `test_items53.js` (called from `test.js`).

### Two real-engine bugs found and fixed on the way (both from round 50, never seen because items had only been soft-rendered)
- **Rings could take the picture down.** three.js r128 sizes an InstancedMesh's colour buffer from `count` at the first `setColorAt`; the
  pools start at count 0, so the ring pool (Gong shockwave, Title Shot target ring, landing ring) had an empty colour buffer. On the real
  engine the round 52 build **loses the WebGL context** (black screen) the moment a Gong Blast is used (reproduced: `GAME=<round 52 page>`,
  give a gong, use it: "CONTEXT_LOST_WEBGL"). Now every pool with instance colours gets a full-size buffer when it is made.
- **A pool with instance colours cannot share its material** with one without (r128 keeps one program per material): the pterodactyl
  pools have their own material.
- Also changed: the ring is no longer additive (it washed out to nothing on a light road such as the boardwalk); each instance's colour is
  its hue and its brightness is its opacity, so the red target ring and the sound rings read on any surface.

### Sounds (made in code; `design/r53_sfx.js`: the game's own sound code in headless Chrome against an OfflineAudioContext, master gain 0.55,
seeded noise; sample peak, and LUFS-M = the loudest 400 ms window by ffmpeg ebur128)
| sound | round 50 peak / LUFS-M | round 53 peak / LUFS-M | what it is now |
|---|---|---|---|
| Ptero-Punch | 0.172 / -37.5 | 0.040 / -37.5 | screech (two rough voices, 950 -> 2350 -> 1250 Hz) + two wing whooshes |
| Meteor (thrown) | 0.349 / -28.8 | 0.203 / -27.9 | falling whistle 2600 -> 520 Hz over a low rumble; the landing is `SFX.slam` (unchanged, 0.296 / -25.5) |
| Nest Drop | 0.132 / -35.2 | 0.086 / -36.0 | squawk + parachute flutter; then the egg crack (0.128 / -44.0) as it opens |
| Lava Nitro | 0.139 / -36.9 | 0.104 / -36.9 | boost whoosh + six rising lava bloops |
| Tar Pit | 0.118 / -35.7 | 0.114 / -38.3 | wet squelch + glorp |
| Camo Scales | 0.099 / -35.2 | 0.087 / -36.0 | six leaf-rustle grains + a soft falling shimmer |
| Stampede | 0.162 / -33.9 | 0.131 / -33.3 | low rumble + nine hoofbeats in three triplets |
| Crest Call | 0.514 / -21.0 | 0.255 / -21.8 | two-note horn honk, Bb2 then F3 |
| Boulder | 0.148 / -36.7 | 0.120 / -38.1 | knock + lumpy rolling rumble |
| Boulder bounce | 0.027 / -56.6 | 0.040 / -52.4 | a stone knock (was a faint blip; the one sound made louder, still the quietest) |
| prize egg | 0.070 / -40.0 | 0.067 / -40.6 | eggshell crack, then the two-note ping |
Every item sound peaks at or below the one it replaces (bounce apart) and is within -2.6 .. +0.9 dB of its loudness. Unchanged: hit, pop,
block, warn beeps, ready, tick, steal, the slow-mo whoosh, music and engine levels.

### Measured
| | round 50 / 52 | round 53 |
|---|---|---|
| 8-kart 3-lap races, `design/r50_field.js 20` (4 lines) and `design/r50_race.js 6 line` / `6 bot` | - | **byte-identical output** (hits per racer 2.36 / 2.63, Meteors 0.05 per race, rival in view 30.0 % / 61.2 %, 0 stuck, 0 respawns) |
| item logic source after the name table, odds tables, tuning values | - | identical (`test_items53.js`: file compare + fingerprints) |
| item draw-call types | 12 | 12 (flame and gong gone; wing and barrel added) |
| item draw calls per frame on the same 40 races (`design/r53_calls.js`), fast / CPU-pace player: mean | 2.53 / 2.39 | **2.43 / 2.33** |
| ...99th percentile / max | 6 / 8 | 6 / 8 and 6 / 7 |
| ...frames with more types in use than round 50 would have had | - | 4.6 % / 7.2 % (a pterodactyl is two types, also while it flies off; a held barrel next to pits on the road) |
| staged use of every item on the real engine, most types at once | - | 4 |
| THREE objects created per frame, stub game loop (`design/r53_perf.js`), demo / race start | 1.66-1.70 / 1.00 | 1.64-1.78 / 1.00 (all from older render code; the item code creates none) |
| triangles: prize egg | 12 (crate), all 29 always drawn | 845, only rows within 220 m (up to 9 eggs, about 7,600 triangles) |
| triangles: other models | 100-700 | pterodactyl 1,508 + 2 x 128, Meteor 482, Tar Pit 669, barrel 730, Boulder 984, Nest Drop 1,045, canister 352, skull 1,144, leaf 68 |

### Real-engine test (three.js r128, headless Chrome, software WebGL)
- `node design/realgl.js /tmp/r53/realgl 30 '#demo'`: **0 errors**, 7 rivals racing, eggs on the road, items used.
- `node design/r53_shots.js action`: every item staged and used in the real game, **0 errors**; `hud` (3 phone sizes), `results` (3 sizes)
  and `clip` (322 frames): **0 errors**. `design/glstudio.js` is a racer studio, so the item models were looked at with its item sibling
  `design/r53_studio.js` (same real three.js, same lights). Models went through three passes (speckles, boulder, tar pit, meteor tail,
  skull horns), then in-game passes (pterodactyl size and height, tar pit height and rim, meteor size and flame colours, ring), icons three.

### Checks
- test.js **249/249** (26 new in `test_items53.js`: names, heroes, callouts, warnings, no old names, ids and order, odds and tuning
  fingerprints, logic source identical, a seeded scrap tick for tick, 12 types, finite geometry, triangle budgets, the egg's colours (gold
  and red, no green, no white), no randomness, ten different icons, the camouflage shader, page text, results CSS, ITEMS.md).
- stubstart **50/50, five runs in a row** (was 47: the place-callout check became two results checks (HUD hidden and callout cleared when
  the panel shows; CHANGE RACER and back, RACE AGAIN); new: 12 item types; PTERO-PUNCH INCOMING! with one pterodactyl and two wings drawn;
  the Lava Nitro and Tar Pit checks now expect the new lines, the lava flames and the held barrel).
- audit 0 / 0 / 0, camaudit unchanged (hidden 1/897, clipping 0/897), spherecheck 0 outside.
  **check.sh: ALL CHECKS OK (SCORE 249/249; AUDIT drive-through hits 0, invisible wall runs 0, floor mismatches 0; CAMAUDIT hidden 1/897
  frames, clipping 0/897 frames).**
- Images: `design/dino_items_r53.jpg` (phone HUD landscape and upright, a row of prize eggs, every model, every icon at slot sizes),
  `design/dino_items_race_r53.jpg` (26 chase-camera shots of every item in the real game, 2x insets), `design/results_r53.jpg` (three
  sizes, HUD hidden, and how it was). Clip: `design/dino_items_r53.mp4` (10.7 s, silent, 640x360, real engine: eggs, Ptero-Punch, Lava
  Nitro, Nest Drop, Crest Call, Stampede, Meteor, Boulder).

### Decisions made while building (for the owner)
- **Prize eggs stand on the road in their nests** (the crates floated 1 m up). Pick-up reach is unchanged. On the canal row the nests sit at
  the water's surface. A taken egg disappears with its nest and both pop back a second later.
- **The pterodactyl is teal with an orange crest**, about 4.4 m across the wings and 1.9 m long in flight (drawn a little higher than its hit
  point so it shows over the karts). It never gets hurt: bop, block or burst, it flies off.
- **The Tar Pit is about 2.4 m across with a raised violet rim and a 1.3 m bone** (the donut was 1.5 m and pink). A flat black puddle was
  close to invisible from the chase camera; the hit radius (1.35 m) is unchanged, the picture now roughly fills it.
- **Crest Call has no object popping up** (the gong did): rings only, as the brief says.
- **Stampede's skull is a generic horned skull**, wider than the kart so the horns show from behind. Bulwark himself has no horns (round 52's
  note about the turtle king); if the owner would rather the aura had none either, it is one model to change.
- **The Boulder knock on a bounce is louder than round 50's** (which was barely audible); it is still the quietest item sound.
- **Upright-phone callout layout** changed as above (needed for the longer lines); the countdown and GO! are 23 px there instead of 34 px.
- Callout lines are the producer's examples; "Gone to ground." keeps the old line's dry full stop.

### Not done / open
- Not seen, heard or felt on a real phone: frame rate with the new models, the camouflage shader on a phone GPU (it compiled and drew in
  desktop Chrome's software WebGL), the sounds on a phone speaker (the Stampede and Boulder rumbles sit low: 100-300 Hz centroid).
- The test browser has no web font, so text widths in the images are the fallback font's (wider than Baloo 2).
- The clip cuts hard between staged scenes (the camera swings for a few frames after each cut); it is silent, as asked.
- Rule notes, nothing changed: a held Tar Pit shows as a barrel but still drops as a pit 1.9 m behind; the Nest Drop's two rolls come
  from the back-of-pack row as before.
- `/home/claude/export_repo.sh` was not read or changed. No new file is inlined into the game. `test.js` now also loads
  `test_items53.js` (it runs without the `*_pre_r53` backups).

## Round 54 (3 Dec 2026): prehistoric Knockout Cove
Owner-approved brief ("Prehistoric fight night"): the town and scenery go stone-age around the same fight night. **Layout untouched**:
road, heights, walls, collision, pads, coins, egg rows, hazards (tram path and timing, waves), racing line and sections are exactly as
round 53 (sim.js, TRACK_SEGS, racingline.js, coins.js, items.js, itemart.js, racers.js, the music and the race flow not edited). Kept: the
boxing ring in the piazza, the ring-walk gantry and its bell, the gold and red bunting and bulbs, the golden-hour sky and light, the
searchlights, the music, the KNOCKOUT COVE name. Only `world.js` changed in the game (game.html untouched). Backups:
`world_v15_pre_r54.js`, `game_v17_pre_r54.html`. Nothing published; the website stays on round 49.

### What changed (world.js)
- **A prehistoric kit** (`P54`, new block after the fight-night prints): tubes along curves, ribbons, cartoon bones, three little crowd
  dinosaurs, tree fern, giant horsetail clump, cycad, small cycad, fern clump. Everything is chosen by a stable position hash, never the
  town's random sequence, so every house, poster and prop of rounds 46-53 stands where it stood.
- **Stone-and-bone town.** Facades are rough fieldstone with round-topped windows (same window spacing, so the window boxes still sit under
  them), house colours are stone (limestone, sandstone, granite, mossy grey; same 12-entry palette length, so the same random picks).
  Shopfronts are stone stalls (log lintel, two open bays, goods on a stone counter, dark slats at kart height). Roofs are thatch with a
  thick fringe over the eaves, tinted per house: straw (most), dark straw, leaf or hide; flat roofs are turf or hide. Awnings are painted
  hides; hanging shop signs are hide boards with a fish, a bone, a speckled egg or a fern; bone brackets; stone smoke stacks; stone ledge
  balconies with bone rails; stone window troughs. **Bones and horns on the fronts** (262 fronts, about 3 in 4 decorated): a rib-bone arch
  round the ground-floor door or stall (in the wall plane, 11 cm proud at most), a pair of horns on a round plaque over 5 m up, or crossed
  tusks under the eaves of tall houses; merged per 300 m cell (one draw call per cell in view), no shadows.
- **The fossil arch** over the start/finish, 10 m before the line: an original cartoon long-neck skeleton standing across the road (hind
  legs on the left outside the crowd barrier, front legs on the right past the sea wall), the spine arching 15-16 m over the road with
  vertebrae and dorsal spines, rib pairs hanging no lower than 12 m, the neck rising on the right and bending down so the skull looks at
  the grid from about 13 m up, the tail curling up over the crowd, festoon bulbs along the spine and neck. Merged into the truss and bell
  mesh (no extra draw call, no shadow, so no dark band over the grid). The ring-walk gantry and bell stand 10 m on, under its gaze;
  spectators are kept out of its feet.
- **The volcano** (east-north-east, about 1.6 km from the line): a dark violet cone with three lava rivers down the side facing the course,
  a glowing crater, a grey smoke plume lit orange underneath, and a herd of seven long-necks grazing on its lower slope (they replace the
  little white villages on the far hills). Unlit, fog off, the evening haze mixed into its colours by hand: it adds no light to the road
  and the light rig is unchanged. A soft additive glow sprite over the crater and 18 slow embers (one instanced set, animated in
  `worldUpdate`, nothing allocated per frame).
- **Plants (instanced, same places and counts):** umbrella pines -> tree ferns, cypresses -> giant horsetail clumps, palms (beach, piazza)
  -> giant cycads, the hill's lemon trees -> small cycads with seed cones, flower bushes along the hill, clifftop, piazza and headland
  walls -> fern clumps (the flowers stay), town pots -> stone pots of ferns. Fronds are single ribbons drawn with a double-sided material.
- **Pterodactyls** replace the gulls: 10 instead of 30, one instanced draw call instead of one mesh each, gliding in slow banked loops 50-80 m
  over the harbour, the north sea off the clifftop, the lighthouse and the bay. Dusky mauve with a dark crest, so they can't be mistaken
  for the Ptero-Punch item (teal, orange crest, gloves).
- **Footprints:** three-toed trails across the promenade after the start (s 98-140), across an old-town street (s 270-300) and along the
  clifftop slabs (s 1550-1588), round long-neck prints in the sand beside the boardwalk; flat decals in the existing skid-mark mesh (each
  drawn twice, 56 % dark), 3 cm up, no collision, no floor change. Placed clear of the coin lines, the egg rows and the contrast probes.
- **Champion's Cave:** eight amber blobs (see-through, own material) with a tiny bug inside, in the gaps between the lanterns and the crystal
  clusters, 2.5-4.1 m up; a fossil theropod skeleton and three fossil ammonites on slabs of darker rock above the crystals (5.4-7.8 m up,
  where the arch leans over the verge, so they face down at the road). Round 49's lanterns, crystals, glow strips and sea window unchanged.
- **Signs and posters:** the print atlas is now cut-out shapes (alpha test): stone slabs (chipped edges, chisel grain) and stretched hides
  (wavy outline, stitched edge, lacing holes), with the same fight-night designs painted on ("JAWBREAKER, THE CHAMP" with the T-rex in
  gloves). The harbour billboard is a stone tablet on stone pillars. Promenade barrier boards and hill boards are painted hide and stone.
  **TURBO TYRES -> STONE WHEEL TYRES** (it echoed real tyre names such as Insa Turbo and Turbo Wholesale Tire). **GO JAWBREAKER!** on the
  start grandstand: three wide single-line hides (12.8 x 1.6 m) instead of six short ones in a row, which read as broken words; every print
  in the atlas is one line per phrase (checked with `node design/r52_atlas.js`, which now passes `rnd` to the atlas code).
- **Light prehistoric touches:** the lighthouse is a stone tower with timber gallery, bone rails and an iron fire basket with flickering
  flames (unlit; it lights nothing), the keeper's hut stone with a thatched roof; the aqueduct has bone ribs arching over its water
  channel at every upper pier and vertebra knobs along the string course (merged with the champion's belt); the tram is a stone-wheeled
  timber cart with a hide canopy on bone posts, four little dinosaur passengers, torches and a KNOCKOUT COVE hide board (same 13 x 2.7 m
  size, same path and timing; 3 draw calls, the tram was 25), its rails are stone ruts, its catenary timber poles and a rope; the moored
  and sailing boats are log rafts with hide sails; the harbour crane is timber; the hilltop chapel is stone and thatch with an amber
  window and a horn totem instead of the cross.
- **Crowd:** every spectator is a little cartoon dinosaur (instanced as before): round theropods, crested duck-bills (they hold the signs)
  and frilled horned ones; each crowd set uses one species, so no extra draw calls; they face the road. Crowd colours keep Jawbreaker's
  gold and red; white and ink became lime and teal (a hide can't be white or black).

### The volcano can't be seen from both the start straight and the clifftop
The start straight runs east and the clifftop runs west (headings 0 and 170-194 degrees), so their views don't overlap. A scan of
positions every 100 m from 1.1 to 3.7 km round the course (phone-landscape field of view, the chase camera along both stretches)
found no spot in view from both. It
stands east-north-east, where the start straight looks and against the deep evening blue where the glow reads best. Measured with
`node design/r54_volcano.js` (the bot's lap through the game camera, occlusion by houses and hills): **in view 6.6 s of a 44.9 s lap**:
start straight 2.1 s, old town 0.7 s, canal 0.3 s, hill 1.6 s, beach 0.9 s, the run to the line 1.0 s (the plume more often).
The clifftop has the lighthouse fire, the pterodactyls and the sea instead.

### Measured (before = round 53 build, after = round 54; same tools, same views)
| | before | after |
|---|---|---|
| road luminance Y, mean of 14 probes (`design/r48_contrast.js`) | 0.358 | 0.358 |
| road : kerb contrast, mean (min) | 1.887 (1.08) | 1.887 (1.08) |
| road : white kerb (80th pct), mean (min) | 3.04 (1.49) | 3.04 (1.49) |
| road : wall contrast, mean (min) | 2.829 (1.75) | **2.905 (2.06)** (the hill probe went 1.75 -> 2.58; the other 13 probes identical) |
| coins vs road: CIELAB dE / luminance ratio | 63.3 / 1.51 | 63.3 / 1.51 |
| cave detail, every 0.25 s inside the cave (`r45_lapcam.js` + `r49_detail.py`), mean (lowest) | 15.2 (13.0) | **15.3 (12.9)** (target >= 14) |
| scene draw items (soft scene) / instanced sets | 492 / 154 | 431 / 128 |
| GPU programs / geometries / textures after a lap (real engine) | 34 / 517 / 71 | 39 / 484 / 70 |

Draw calls and triangles per chase view, by section. "Round 46 method" = `design/r54_cost.js` (r46_drawcost's culling, one view every
25 m, world only, main pass; before counts the 30 gulls where they are built, at the origin). "Real engine" = `node design/r54_shots.js
cost`: `renderer.info` of the whole frame (shadow pass, racers, eggs, items) with the player put at the same 117 spots on a frozen clock.

| section | views | draw calls (round 46 method) | triangles (round 46 method) | real engine: draw calls | real engine: triangles |
|---|---|---|---|---|---|
| promenade (start straight) | 10 | 235 -> 219 (-6.7 %) | 629k -> 617k (-1.9 %) | 357 -> 338 (-5.4 %) | 682k -> 682k (+0.1 %) |
| town | 15 | 225 -> 226 (+0.2 %) | 770k -> 782k (+1.5 %) | 326 -> 317 (-2.6 %) | 782k -> 797k (+1.9 %) |
| piazza | 3 | 251 -> 253 (+1.0 %) | 862k -> 885k (+2.6 %) | 350 -> 337 (-3.8 %) | 847k -> 870k (+2.7 %) |
| canal | 9 | 161 -> 160 (-0.6 %) | 663k -> 664k (+0.1 %) | 258 -> 249 (-3.5 %) | 686k -> 689k (+0.5 %) |
| hill | 25 | 168 -> 169 (+0.5 %) | 668k -> 676k (+1.3 %) | 264 -> 256 (-2.8 %) | 675k -> 683k (+1.2 %) |
| cliff | 14 | 207 -> 199 (-3.7 %) | 658k -> 667k (+1.4 %) | 318 -> 301 (-5.2 %) | 682k -> 699k (+2.5 %) |
| headland | 9 | 377 -> 329 (-12.8 %) | 773k -> 787k (+1.8 %) | 468 -> 429 (-8.3 %) | 768k -> 785k (+2.2 %) |
| cave | 7 | 175 -> 163 (-6.6 %) | 555k -> 558k (+0.4 %) | 272 -> 255 (-6.3 %) | 567k -> 577k (+1.8 %) |
| air (glide) | 6 | 138 -> 130 (-5.5 %) | 493k -> 481k (-2.4 %) | 259 -> 244 (-5.7 %) | 540k -> 537k (-0.5 %) |
| beach | 16 | 162 -> 148 (-8.8 %) | 521k -> 512k (-1.7 %) | 262 -> 248 (-5.6 %) | 546k -> 542k (-0.7 %) |
| causeway | 3 | 367 -> 324 (-11.8 %) | 802k -> 825k (+2.8 %) | 435 -> 410 (-5.9 %) | 810k -> 833k (+2.9 %) |
| **whole lap** | 117 | 207 -> 197 (-4.8 %) | 657k -> 661k (+0.6 %) | 308 -> 293 (-4.8 %) | 676k -> 684k (+1.3 %) |
Busiest view: round 46 method 421 -> 376 calls, 894k -> 921k triangles; real engine 524 -> 486 calls, 882k -> 915k triangles.
Budget (+5 % everywhere, +10 % in the cave) met with room. The first full build was +45 % triangles: the 1,600 small cycads (were lemon
trees at ~30 triangles) and the crowd. Per shape now: dinosaurs 158-210 triangles (fans were 130-230), tree fern 170, horsetail clump
237, cycad 183, fern clump 48, small cycad 48; window-box blooms 40 (were 100). The savings that pay for the arch, the volcano, the cave
and the house bones: the gulls (30 meshes -> 1 instanced set), the tram (25 -> 3), the village boxes, lighter blooms and fronds.

### Real-engine test (three.js r128, headless Chrome, software WebGL)
- `node design/realgl.js /tmp/r54/realgl 30 '#demo'`: **0 errors**, race running, 7 rivals moving, 14 skinned meshes.
- `node design/r54_shots.js views|cost|lap|clip` (new; frozen clock, demo-mode bot, player put at fixed spots; `GAME=<html>` for the round 53
  build): 0 errors in every run, before and after. Five look passes on the real engine: the stone was too dark and busy (bigger, warmer
  stones and a lighter palette), the arch too thin with its skull above the frame (thicker bones, neck bent down to 13 m), fossils sunk
  into the lumpy cave rock (domed slabs standing 34 cm proud), the amber reached into the drivable area at 2.6 m (audit hit; moved up to
  2.5-4.1 m and flattened), footprints too faint (drawn twice, larger), the lava rivers vanished when the fronds went single-sided
  (lava kept double-sided), the beach lost its tall trees (giant cycads 6.6 m).

### Checks
- test.js 249/249; stubstart 50/50 **five runs in a row**; stublap and stubrun pass.
- audit 0 drive-through, 0 invisible wall runs, 0 floor mismatches, camera corridor empty; camaudit identical to round 53 in all six modes
  (bot hidden 1/897, clipping 0/897; weave 0/5, left 0/6, right 0/6, medL 0/7, medR 0/6 in hidden/clipping); spherecheck 0 outside
  (93 chunks). **check.sh: ALL CHECKS OK (SCORE 249/249; AUDIT drive-through hits 0, invisible wall runs 0, floor mismatches 0; CAMAUDIT
  hidden 1/897 frames, clipping 0/897 frames).**
- Images: `design/prehistoric_before_after_r54.jpg` (14 spots, real engine, before | after, with each view's draw calls and triangles:
  the grid and the arch, the start straight with the volcano, the arch from the grid, the piazza ring, an old-town street, the hill town,
  the clifftop, the lighthouse turn, the cave entry, the cave's low road with the fossil skeleton, the ledge lane, the beach, the run to
  the line, a wide view of the harbour and the volcano), `design/prehistoric_lap_contact_r54.jpg` (one demo lap, a frame every 1.5 s).
  Clip: `design/prehistoric_lap_r54.mp4` (15 s, silent, 640x360, 30 fps, real engine: from the line through the town, the piazza and the
  canal). New tools: `design/r54_shots.js`, `design/r54_sheet.py`, `design/r54_cost.js`, `design/r54_volcano.js`.

### Decisions made while building (for the owner)
- **The volcano is east-north-east**, seen from the start straight, the town, the hill and the run to the line, not from the clifftop (see
  above). If he wants one on the clifftop too, it would be a second volcano in the west (about 3 more draw calls in those views).
- **Gulls became pterodactyls** (10 of them). **The white villages on the far hills are gone**; a long-neck herd grazes on the volcano.
- **Kept as they were** (not in the brief): the harbour Ferris wheel, the giant inflatable glove, the windmill on the headland, the
  beach huts, umbrellas and surfboards, the lifeguard towers, the street lamps. Easy to restyle if he asks.
- **Restyled beyond the letter of the brief, for the stone-age look:** the crane (timber), the chapel (stone and thatch; the cross became
  a horn totem), the tram's catenary (timber poles and a rope), boat-to-raft also for the sailing boats.
- **Crowd species:** round little theropods on the start tiers, the grandstand, the piazza and the beach; crested duck-bills hold the signs;
  frilled horned ones behind the promenade barrier, round the piazza and on the bridges; crested duck-bills in the hill grandstands.
- **Footprints darken the road by 56 %** where they lie (a skid mark is 34 %); none lies on a coin line, an egg row or a pad.
- **The cart has four little dinosaur passengers** (merged into its mesh, no extra cost).

### Not done / open
- Not seen on a real phone (software WebGL only): the alpha-tested posters at phone resolution (edges may look a little ragged at a
  distance, by design), the double-sided fronds, frame rate. Triangles and draw calls per view are within budget on both measures.
- The clip and the images use the fallback font (no web font in the test browser).
- `/home/claude/export_repo.sh` was not read or changed; no new file is inlined into the game (only world.js changed).


## Round 55 (3 Dec 2026): the 3D Jawbreaker in the game
Owner: "his eyes need to be more expressive and human and cartoon like. not black. can you bring this model over to the mobile version?"
- Eyes: separate parts on the head bone (white eyeball, brown iris 0x8a4a1a family, black pupil, glint, skin-coloured upper lid cap,
  brown brow), built in Blender (`jb13_eyes.py`, settings in `eye_params.json`). The first try let the iris poke through the closed lid
  (iris outside the lid radius) and scaled the whole pupil group (iris sank into the eyeball): fixed.
- Phone model: Blender's collapse decimation of this TRELLIS mesh below ~60k makes long slivers (edge p99 0.32 m, max 1.6 m) from
  both the 60k body and the 700k original. Fixed by re-running TRELLIS.2 in ComfyUI with DecimateMesh 30000 BEFORE unwrap and bake
  (same seeds = same model, 96 s), then copying weights from the rigged 60k body (Data Transfer, nearest face). Clean: edge max 0.17 m.
- In three.js r128 the GLB textures are sRGB-decoded but the renderer writes linear, so the model looked dark brown: puppet materials
  are Lambert with LinearEncoding maps, like the rest of the game.
- realgl.js loads over HTTP (BASE) because fetch() of racers/*.glb fails on file://.
