# Gull Cove vs a Mario Kart 8 course: why it feels lacking (expert diagnosis, 29 Nov 2026, round 45)

Reviewer: MK8 design expert (skill `mk8-design-expert`, scorecard F and G, blind-spot rules 1(c)), with `level-design` and `arcade-racing-design`.
**Diagnosis only. No game file was changed and nothing was published.** New analysis scripts: `design/r45_analysis.js`, `design/r45_lapcam.js`, `design/r45_density.js`, `design/r45_field.js` (all read-only).

Owner's question: "To me it is lacking compared to a mario kart track and I want to see if the expert can figure out why."

## What was looked at

| Evidence | Where |
|---|---|
| One race lap through the game camera, a frame every 1.5 s, Pip (planner bot) plus the 7 CPU rivals, rocket start | `design/track_lap_contact_r45.jpg` (frames #00-#29; red labels = less on screen than MK8's emptiest frame) |
| The lap in time: sections, events, height, corner radius, detail on screen, water in view | `design/track_timeline_r45.png` |
| The layout from above with seconds marked | `design/track_plan_r45.png` |
| Corner list, straights, drifts, heights, widths, event log | `node design/r45_analysis.js` (bot flying lap 41.98 s) |
| Objects standing near the road, per section | `node design/r45_density.js` |
| How often a rival is in view, by player pace | `node design/r45_field.js` |
| MK8 DX footage, 1080p60, on the owner's PC (own browser tab) | Mario Kart Stadium race GqzCKAZ2apQ, lap 1 (20-59 s, 27 frames, measured); Toad Harbor race iUHJ7Xk_XI8 (fmt 299 = 1080p60), lap 1 (21-70.5 s, 34 frames, viewed) |

"Detail" below = mean luma edge strength per pixel on a 320x180 frame (same formula on both games). MK8 Stadium race lap 1: **mean 23.2, lowest frame 14.2, highest 34.7** (n = 25). The soft renderer has no texture filtering, which makes Turbo Loop look *more* detailed than it is, so a gap here is real.

---

## The ranked reasons (most Mario Kart feel lost first)

### 1. The middle 40 % of the lap is a plain country road (hill, clifftop, headland: 13.5-30 s)
- **What is wrong.** Once the road leaves the town it becomes a wide grey slab with a red-white kerb, flat green grass, a few cypresses and sky, and it stays that way for about 16.5 s. Frames #10-#19 are hard to tell apart. The theme the owner chose ("seaside cliffs") is not in the picture: the cliff drop and the sea are hidden behind the parapet.
- **Evidence.**
  - Detail on screen: town and promenade 20-31; **hill/clifftop/headland 12.9-17.7 (mean 14.3)**, at or below MK8's emptiest frame on 8 of 11 frames (contact sheet, red labels). Cave 3.6, cave exit 8.1, glide 10.1.
  - Tall objects (≥ 2 m) in the band 0-12 m outside the walls, per 100 m, left / right: town 56 / 53, piazza 126 / 133, promenade 139 / 111; **clifftop 5 / 18, headland 5 / 0, beach 4 / 13** (`r45_density.js`). That band is what streams past the screen edge at speed (`arcade-racing-design` 2: near-road detail is the biggest speed cue).
  - Water in view (below the horizon): ≥ 5 % on only 5 of 30 frames (canal, a sliver on the clifftop #15, cave exit, glide, wave lane). The coast runs 9 m past the right wall of the clifftop (world.js line 93, "a sheer drop to the sea"), but from 3.35 m up behind a parapet the sea is out of sight.
  - The lighthouse is in the middle of its own 80 m turn (world.js line 101), so it is **never in frame during the "lighthouse turn"** (25.5-27.3 s; frame #17 has no lighthouse). It is in frame 9.0 s of the lap, mostly as a far object (landmark scan, occlusion ignored).
  - From about 15 s a player at the bot's pace is in 1st with no rival within 60 m for the rest of the race (frames #10-#29 "riv0"), so nothing moves in these frames either.
- **How MK8 handles it (principle).** Every section is a themed scene with something tall close to the road on at least one side, and the climb happens *through* the themed place, not after it. Toad Harbor climbs and drops through its own streets with walls, awnings and bunting at the road edge in almost every frame (iUHJ7Xk_XI8 39-49 s), and the sea and boats sit right beside the road (30 s). Stadium never has an open, empty frame: stands, screens, pipes, light strips (GqzCKAZ2apQ 26-46 s). Landmarks sit where the camera looks (at the end of a straight, on the outside of a turn).
- **Fixes (original, structure only).**
  1. *The town climbs the hill* (medium-large, world.js only): terraced houses, stairs, garden walls, washing lines and arches along the hill road and both hairpins, so the old town carries on up the hill. Felt in the first 5 s after the canal: buildings still at the road edge as the road tilts up.
  2. *A cliff edge you can see* (medium): on the clifftop and the lighthouse turn, swap the tall parapet for a low rail or bollards on the sea side, bring the cliff edge to 3-5 m past the kerb and keep the sea 25-30 m below in view, with surf on rocks, sea stacks and gulls. On the land side, a rock face or a terrace wall. Felt in the first second of the clifftop: half the screen turns blue.
  3. *Put the lighthouse where the camera looks* (small-medium): stand it on the outside of the turn or at the far end of the clifftop straight, so it grows for 3 s and then sweeps past the windscreen through the turn. Felt in the first 2 s of the clifftop.
- **Target to test:** detail ≥ 18 on every frame from 13.5 to 30 s; ≥ 25 tall objects per 100 m on at least one side; water ≥ 15 % on the clifftop frames; lighthouse in frame for ≥ 2 s inside its turn.

### 2. There is nothing to pick up, so the route choices can't be felt (no coins or item boxes)
- **What is wrong.** In 42 s the player meets 9 dash pads and 2 glide rings, and nothing else to collect or aim for. The six route choices (piazza, canal, headland cut, cave ledge, sea lane, sand cut) are priced only in time: 0.27-0.35 s (score.js, round 40). A player can't feel 0.3 s, so the splits look cosmetic.
- **Evidence.** In both MK8 videos something to collect is on screen every few seconds: Stadium item-box rows 9 s and 31.5 s after GO, coins in the counter and on the road (GqzCKAZ2apQ 30.5 s, 53 s); Toad Harbor coins on the climbing streets and the harbour run (iUHJ7Xk_XI8 39-42 s, 63-70.5 s) and an item in hand in most frames. MK8 courses place 23-47 coins (skill 6) on corner lines and riskier routes, and 3 box rows per lap at section seams (skill 9.1).
- **Owner's words:** "items come next" (29 Nov plan). So this is planned, not "differs on purpose". The point here is that **coins belong to the track design**, not only to the item system.
- **How MK8 handles it.** Coins draw the line through corners, sit on the risky lanes and pay out as speed (+0.5 u/f, +6.6 % at 10, DM). Box rows mark the seams. Routes are priced in coins and items as well as time.
- **Fixes.**
  1. *Coin lines* (medium: pickup, speed bonus capped at 10, drop 3 on a hit or fall, respawn, HUD counter): 30-40 coins, in clusters of 3-6 on drift lines and on every risky lane (canal water lane, cave ledge, sea lane, headland and sand cuts). Felt within 2 s: a coin line leads into T1.
  2. *Box rows at the three seams when items arrive* (part of the item build): under the old-town arch after T1, at the start of the hill climb, at the cave mouth.
- **Test:** each risky route carries more coins than its safe twin; a bot taking every risky lane reaches 10 coins on lap 1.

### 3. Every corner is the same shape
- **What is wrong.** All 14 ground corners are perfect circular arcs (radius change inside each arc: 0.00, `r45_analysis.js`) of **55-90 m** radius: 60, 65, 65, 60, 70, 70, 55, 55, 80, 90, 90, 90, 85, 90 m (`TRACK_SEGS`, sim.js 113-143). The road is either straight (20.7 s per lap) or inside that one radius band (20.2 s). Fast sweepers (110-250 m) last 1.1 s per lap. None is tighter than the kart's tight drift circle (~50 m), so no corner asks for more than a held drift: the bot never drops below 83 % of top speed and is below 85 % for 0.42 s a lap. Town corners come every 1.2-2.3 s, alternating left and right at 60-70 m: a metronome.
- **Both directions checked:** too hard, no (no corner is tighter than the drift circle); too same, yes.
- **How MK8 handles it (principle, no published radii: unsourced risk, flagged).** A course mixes flat-out kinks, long sweepers, drift corners, U-turns that need an early or inside line, S-bends, and corners that tighten or open. Corners often have something at the apex (an island, a raised inside lane, an off-road cut) that makes two lines. In the footage, the Stadium's long anti-grav bends and Toad Harbor's tight climbing street corners are clearly different shapes from its harbour-front curves.
- **Fixes.**
  1. *Two or three fast sweepers* (150-250 m, flat out, no drift needed) on the climb or the clifftop, where the player can change lanes (medium: TRACK_SEGS and features, re-bake the CPU line).
  2. *One tightening corner and one opening corner* (variable-radius segments in the turtle, e.g. a 120 m arc easing into 45 m; medium-large: needs a new segment type).
  3. *One corner with a feature at the apex*, e.g. a statue or tree island in the beach corner or a hairpin with a raised inside terrace lane (medium).
- **Test:** at least 4 distinct corner types per lap; ≥ 3 s per lap in 110-250 m sweepers; one corner where the bot's speed dips below 80 % without a drift.

### 4. Half the lap is flat
- **What is wrong.** Height comes in one block: the road sits at 2-4 m from 0 to 13.4 s (town) and at 2-3 m from 34 to 42 s (coast), climbs 28 m in 9 s on the hill, then drops 21 m in the glide. Total road climb 35 m; road descent without the glide only 14 m. The camera rarely sees the road ahead rise or fall in the town or on the coast.
- **How MK8 handles it.** The road keeps rising and falling: Toad Harbor's town streets climb and dive (iUHJ7Xk_XI8 39-49 s up, 63-70 s down to the harbour); Stadium has dips and the anti-grav twist. MK8 publishes no height numbers, so this is an **unsourced risk** (measure Toad Harbor next time).
- **Fixes (all terrain, no add-on ramps: owner rule).**
  1. *A hill in the old town* (medium): streets rise 6-8 m to a crest that drops into the piazza, then fall to the canal, so the fountain appears over a brow. Felt 4-6 s after GO.
  2. *A descent from the headland to the cave mouth* (medium): the road dives 6-10 m into the cave, instead of the cave mouth sitting at clifftop height.
  3. *A rise and fall on the coast* (small-medium): a gentle rise along the boardwalk or a dip under the promenade grandstand before the line.
- **Test:** no run of more than 6 s within ±1 m of height; at least 4 crests or dips the camera sees per lap.

### 5. The set pieces are short, dark or hands-off
- **What is wrong.** The set-piece count is fine (one every 3-4 s: piazza 6.8 s, canal 11.5 s, hairpins, crest 24.3 s, lighthouse turn, headland cut, cave 29.8 s, glide 31.9 s, waves 36 s, sand cut, humpback 40.6 s). But:
  - **Cave:** about 1.5 s inside and the emptiest frame of the lap (detail 3.6, frame #20): a brown tube with a few small crystals.
  - **Glide:** about 2.2-2.9 s on a set height line with soft steering only (sim.js `glide`, `glideYaw` 0.62). It is a nice view (#22) but there is little to do.
  - **Tram:** only on the promenade (s 30-122), so it is gone after the first 2 s of each lap.
  - **Lighthouse turn:** the landmark is out of frame (reason 1).
- **How MK8 handles it.** Set pieces are big, lit and close: Stadium's anti-grav section shows other parts of the course around and above you and has fireworks overhead (GqzCKAZ2apQ 35-47 s); its glide flies over the stadium with the landing in view (54.5-57.5 s). Toad Harbor's wall section tilts the world (54-58.5 s). Glides have coins or boxes in the air and more than one landing.
- **Fixes.**
  1. *Cave lit like a show* (small): lanterns or glowing crystal clusters every 6-10 m at the road edge, bright lane lines, a sea window or waterfall opening halfway along. Felt the moment you enter.
  2. *A glide with choices* (medium): a little float/dive control and two landing lanes (the beach arch deck or a sand spit with a pad), with coins or rings on each line.
  3. *Something moving in the middle third* (small-medium): flags and pennants that flap, gull flocks on the cliff, a funicular or cable car on the hill seen from the hairpins.

### 6. The road surface is one grey slab
- **What is wrong.** Grey covers 42-85 % of the lower frame on most of the lap (cobbles in town, asphalt on the hill and clifftop); only the piazza (terracotta) and the boardwalk (planks) differ. The hill and clifftop asphalt carries nothing but faint tyre marks (#11-#18). With the road now 23-30 m wall to wall (owner's choice, 29 Nov: "the track feels narrow"), the slab fills more of the screen.
- **How MK8 handles it.** The road itself is decorated: coloured kerbs and edge tiles, painted lines, dash panels, glowing strips, tram rails, decals, and the shadows of overhead structures (Stadium 32-45 s, Toad Harbor 63-70 s).
- **Fix** (small, world.js textures only; width stays as chosen): edge lines and a centre line on the hill road, worn patches, painted arrows before the hairpins, stone gutters, a sponsor decal on the clifftop straight, the shadow of the aqueduct and of bunting on the road. Felt at once on the climb.

### 7. A fast player races alone (pace-dependent; race systems, not the track)
- **Evidence** (`r45_field.js`, 3 laps, 8 karts): a player at the bot's pace has a rival in view (4-70 m ahead) **11 % of the race** and is alone for 108 s in a row. At CPU pace, 96 % (191 contacts); 3 % slower, 92 % (7th); 7 % slower, 60 % (8th). The governor only holds CPUs back, so whoever beats CPU pace (43-45 s laps) leaves the field after about 15-19 s and sees an empty course.
- **Why it matters here:** it makes reason 1 worse, because the empty middle third has no karts in it either. In MK8 a leader is also often alone (Stadium video, 1st from 13.5 s), but items fired from behind keep the pack present. **Fix** (when items come, ask first): leader-seeker and homing items; CPUs keep their drift and boost skill on the back straight; no speed boosts on screen.

### 8. The course never shows itself from another level
- **What is wrong.** The road never passes over or under itself (`track_plan_r45.png`); the aqueduct crosses it twice and that's it. From the hill you can't see the town streets you just drove, and from the clifftop you barely see the beach you will land on.
- **How MK8 handles it.** You often see where you have been or where you are going: Stadium's anti-grav section has other parts of the course around and above you (GqzCKAZ2apQ 38-45.5 s); glides show the landing.
- **Fix** (large if it changes the layout, small if it's only views): open sightlines from both hairpins down to the town and canal and from the clifftop to the beach and causeway; later, a bridge where the hill road crosses over an earlier street.

---

## Scores (skill 12.1), with evidence

| Row | MK8 target | Turbo Loop now | Score |
|---|---|---|---|
| **F. Course structure and flow (weight 15)** | | | **7.0** (was 8.5) |
| 3 sections with seams | scene change at seams | town / hill and cliffs / coast; glide closer | 9 |
| Lap 35-50 s | staff 37.7-49.8 s | bot 41.98-43.68 s, CPUs 43-45 s | 10 |
| Run-in before drift corners, no rushed landing | time to set up each drift | yes; glide lands 3.3 s before the beach corner | 9 |
| Routes priced | 2-4 priced routes | 6 routes, 0.27-0.35 s, time only (no coins or boxes) | 6 |
| Moving hazard with warning | readable cycle | tram (promenade only) and waves | 8 |
| Final lap changes something | tempo/key lift | music x1.06 and sting | 8 |
| Corner variety (new probe) | mix of shapes (unsourced risk) | 14 circular arcs, all 55-90 m, 1.1 s of sweepers | 5 |
| Height through the lap (new probe) | keeps rising and falling (unsourced risk) | 50 % of the lap within 2 m of sea level | 5 |
| Full field (probe 12.4) | pack present | 11 % rival in view at bot pace, 96 % at CPU pace | 6 |
| **G. Course presentation (weight 10)** | | | **6.5** (was 8.5) |
| Road/off-road value step, kerbs | clear | yes | 9 |
| Detail where the camera lives | dense in every section | town 20-31; middle third 14.3 (MK8 mean 23.2, low 14.2); cave 3.6 | 5 |
| Landmark visible most of the lap | one landmark most of the lap | aqueduct 9.3 s, lighthouse 9.0 s (none during its turn), wheel 7.5 s | 7 |
| Theme visible | in every section | sea in view on 5 of 30 frames | 5 |
| No flat "clay" surfaces | detailed surfaces | plain asphalt slab and flat grass on the hill and clifftop | 6 |
| One lighting mood, audit.js clean | | yes; audit and camaudit pass | 9 |

Why lower than this morning's review: that review scored F and G from numbers and a few chase renders. This one followed a full race lap through the game camera next to two MK8 laps, and added the new probes. No MK8 number exists for corner shapes, height or near-road density, so under blind-spot rule 1 those rows can't pass on "no source".

## What I could not check
- **Saving MK8 frames.** No MK8 frames are saved here: earlier this day Downloads access was declined, and there is no other path from the browser to this workspace. So there is no MK8 side-by-side JPG. The comparison uses frame timestamps and in-page measurements.
- **Toad Harbor numbers.** Its 34 frames were viewed, but the detail numbers were lost when the browser pane closed during the rate-limit pause. I did not reopen the pane, because its first new tab would be the one with id "seed". To do next: Toad Harbor detail, height and road width with the same formula.
- **Browser incident.** My first `preview_start` call reused the pane's only tab, id "seed", and loaded the Stadium video in it (that tab was already on youtube.com). I noticed at once, did not touch it again, opened my own tab (tab-3) for all the work, and left the pane closed. The owner may want to check that tab.
- **The real renderer.** Real WebGL on his phone (antialiasing, texture filtering, fog, frame rate) was not checked; the soft render flatters fine texture.
- **Sound** per section (no audio capture). **The owner's own pace**, which decides reason 7.
- **MK8 corner radii and height profiles** (none published; footage timing only).

## If you only do three things
1. **Rebuild the look of the middle third** (13.5-30 s): the town climbs the hill, a cliff edge with the sea in view, the lighthouse where the camera looks. *Felt in the first second after the canal.*
2. **Coin lines on the track now** (box rows at the seams when items come), so every route has a visible prize and the road always offers something to grab. *Felt in the first 2 s.*
3. **Reshape corners and heights**: add fast sweepers and one tightening corner, a crest into the piazza, and a dive into the cave, all from terrain (no add-on ramps). *Felt 4-6 s after GO.*

Ask the owner before any of these: each is a design change.
