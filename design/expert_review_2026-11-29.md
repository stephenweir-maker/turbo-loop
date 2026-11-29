# Turbo Loop vs Mario Kart 8: expert review, 29 Nov 2026

Reviewer: MK8 design expert (skill `mk8-design-expert`, comparison workflow 1b and scorecard 12). **Review only: no game file was edited.**

What was done: read `sim.js`, `game.html`, `world.js` (zones), `RESEARCH.md` (rounds 1-39). Ran `node test.js` (60/60), `node design/score.js`, bot logs, the racer chase-camera render (softrender2 + racers.js, shadows off for a clean outline mask), and `design/camaudit.js`. Every "measured after the change" number below comes from **scratch copies in `/tmp/tlx`** (copies of sim.js and the design tools with the proposed edit), never from the game files. No footage this time (YouTube is blocked, the PC is offline), so each item says what footage would confirm.

Labels as in the skill: DM = datamined, derived, inference, obs = expected but unsourced, ESTIMATE.

---

## 1. Scores (weights from skill 12.1)

| # | Category | Weight | Producer | Mine | Evidence (one line) |
|---|---|---|---|---|---|
| A | Handling | 10 | 9 | **9** | Grip yaw 0.66 rad/s at top speed (≈ Lv12 of 0.39-0.84), grip radius 87.8 m (default 100 ±15 %), tight drift ~50 m (56 ±15 %), 0-90 % in 2.50 s, walls push off over 0.18 s rather than sticking (test.js). |
| B | Drift and mini-turbo | 20 | 7 | **6.5** | Entry 0.55/0.80/0.93, exit 0.18 s and start ≥55 % all match. But the tiers use the "Default" row (orange 2.18 s, purple 3.65 s; real builds 1.43-1.83 / 2.20-2.79 s) and the drift is held down to 4.2 m/s (MK8 ends it below 50 %). The producer missed something: **the boost barely arrives**. A blue release from 57.3 m/s peaks at 60.9 m/s (×1.015) only at its end (0.53 s), and orange reaches ×1.07 only after 1.5 s (scratch trace). MK8's boost accel 0.125-0.135 u/f per frame works out to ×1.1 in about 10 f. |
| C | Other boosts and hazards | 5 | 8 | **7** | Trick 0.45 s ×1.30 and grass cap 55 % are fine, and the glide lands 3.3 s before the next corner. But on the phone **a rocket start is impossible**: touch has no gas, and auto-gas is off during the count (game.html 316). The rocket start is also a single tier, and it only gets you to T1 0.25 s sooner (3.02 vs 3.27 s, bot). Dash pads reach ×1.22 only slowly. |
| D | Camera | 10 | 8 | **7** | Horizon ~28.7 %, the kart stays near centre in a drift, the camera never spins with the kart, and camaudit shows 0 clips. But **Pip fills 22 % of the screen width and 55-99 % of its height, wheels touching the bottom edge** (soft render today, vFOV 57°), against MK8 footage of 13-15 % and 53-87 %. The 56-89 % row in RESEARCH.md was measured on the old kart. |
| E | Speed feel and feedback | 10 | 8 | **7.5** | 3+ feedback layers per tier and boost, the engine holds a steady tone at top speed, and props stand near the road. Missing: the **pre-start rev** (gas during the count gives no sound, rumble or visual; MK8's strongest rumble is this rev, 8.2). 60 fps on the phone and kart lengths/s are not measured (capped at 8). |
| F | Course structure and flow | 15 | 8 | **8** | 3 sections, 45.3 s lap, glide closer, tram plus waves with warnings. The six routes save only 0.12-0.22 s. The "0.50 s run-in at corner 4" is a score.js artefact (line 76 credits a fixed 30 m to every S-bend flip), not a real problem. |
| G | Course presentation | 10 | 8.5 | **8.5** | Road/off-road value step and kerbs, landmarks, audit.js clean. Chase renders today look good. Not seen on his phone. |
| H | Audio and music | 7 | 7.5 | **7** | Original loop, and the final lap is +6 % (but done as a 1.5 s pitch glide with no sting). No change at the seams. Music plays straight through the countdown (MK8 starts the race music on GO, obs). No pre-start rev. |
| I | HUD, controls, touch, front end | 8 | 8.5 | **7.5** | Callouts top, info in corners, menus work with taps. Pad/touch parity is broken twice: touch can't rocket start, and touch fast-charges at 15 % deflection while the pad needs 30 %. A boost callout can overwrite "FINAL LAP!" (call() has no priority). |
| J | Race systems | 5 | N/A | **N/A** | Not built (single player). |

**Overall (weighted, A-I): 7.5 / 10** (producer 8.0). Sum 714 / 95.
**Projected after do-now items 1-9: about 8.4.** D and E stay capped at 8 until footage, and B's tier timing is still unconfirmed against a known MT build. Getting to 9/10 needs the footage pass and, later, rivals (J).

---

## 2. Ranked change list

Order: first-30-seconds feel (skill 1b step 4). Make one change per build and run `./check.sh` after each. All "after" numbers are from the scratch copies.

### 1. Real spark ladder: Lv10 thresholds (do now)
- **Change:** `sim.js` T, `mtThresh: [250, 660, 1100]` -> `[242, 514, 786]`. Nothing else moves: `mtFrames` 30/90/150 and `boostMul` 1.10 are already exactly Lv10, and the HUD bar reads `T.mtThresh`.
- **MK8 evidence:** skill 3.2-3.3, DM. The "Default" row 250/660/1100 is a fallback that no build uses (orange 660 and purple 1100 are above even Lv1's 590/900). Lv10 gives 0.81 / 1.71 / 2.62 s at 5/f. Real DX builds run 1.43-1.83 s (orange) and 2.20-2.79 s (purple). Footage showed orange at ~1.6 s (8.1).
- **Felt:** the first drift at T1 starts ~3.3 s after GO. A held tight drift there lasts ~1.8 s, so it now **releases orange instead of blue at ~5 s**. Per lap with fast charge (corner arcs at 57 m/s): 7 blue / 5 orange / 0 purple now, about 4 / 5 / 3 after (both hairpins and the beach corner go purple; the lighthouse turn falls 0.03 s short).
- **Test:** in test.js set 'tight: orange' to [1.66, 1.76] (measured 1.700) and 'tight: purple' to [2.57, 2.67] (measured 2.617). Blue stays in [0.78, 0.9] (0.800). In 'orange boost length', change the hold `t<3` to `t<2.2`, otherwise the kart reaches purple and the test reads 2.52 s. Bot: laps 45.6/44.9/44.9, 0 hard hits. The bot is a slow-charging planner and gets only 19/3/3 tiers; humans will get more.
- **Risks:** together with the lenient touch rule (item 8), touch drifts reach orange on almost every 90° corner. That is MK8-like, but item 8 keeps the "steer into the turn" requirement. Footage would confirm the level (13.2 item 12, videos 2 and 20 with a known MT build). If footage shows Lv14-16 (orange ~1.6 s), move to Lv12 (234/497/761) later.

### 2. Mini-turbo punch: the boost arrives on the release frame (do now)
- **Change (sim.js):**
  - Line 394: `sp += Math.max(boosting ? T.boostAccel * (1 - u) : 0, T.accel0 * (1 - u * u)) * dt;` -> `sp += (boosting ? Math.max(T.boostAccel, T.accel0 * (1 - u * u)) : T.accel0 * (1 - u * u)) * dt;` (the boost acceleration is constant up to the boost speed, not faded by (1-u)).
  - T: `boostAccel: 34` -> `60`.
  - Line 400, the glide: `if (k.glide && sp < k.speed) sp = k.speed;` -> `if (k.glide && sp < T.vmax * 1.1) sp = T.vmax * 1.1;`. The glide gets a floor of 1.1 × vmax instead of holding whatever the glide pad gave, so faster entries ease down to it at the existing 6 m/s².
- **MK8 evidence:** skill 3.2 "Boost accel" column (DM): Mini 0.1395 -> 0.13 (default 0.135), Super 0.1295 -> 0.12 (0.125), Trick 0.21 u/f per frame. Converted per skill 0.4 rule 4 (×k×60) that is 59-66 m/s². This is derived, and the per-frame meaning is inferred the same way as the accel limiter, whose 0.08 -> 37.9 m/s² TL's `accel0` 35 already matches. Boosting accelerates about 1.6× harder than normal driving and reaches ×1.1 from a 95.5 % drift exit in ~8-10 f. Skill 15, "Boost does nothing": MK8 sells a gentle ×1.1 by delivering it at once and for long.
- **Measured (scratch):** a blue release from 57.3 m/s goes to 62.3 m/s at +0.10 s and ×1.10 (66.0) at +0.17 s; now it is 58.0 at +0.10 s and a ×1.015 peak at 0.53 s. Rocket start reaches T1 0.85 s sooner than a normal start (now 0.25 s). Bot laps with item 1: 42.6 s average (was 45.3; inside 40-50), 0 hard hits, 69 scrape frames (≤150), 1.8 s on grass (≤3). Glide 2.55 s (2.2-3.0), touchdown 66.0 m/s, first wave 1.55 s after touchdown. Without the glide floor it is 2.45 s and 1.38 s, eating into the 1.5 s reaction gap that round 6 set.
- **Felt:** the rocket start (0-1 s) and every release from the T1 drift (~5 s): the FOV kick, the flame and now the actual speed all land together.
- **Test:** new check in test.js: release blue, orange and purple from a tight drift at vmax and assert speed ≥ 1.09 × vmax within 12 f of the 'boostN' event. Existing bot checks: lap 40-50 s, 0 hard hits, scrapes ≤150, grass ≤3 s, glides 3/3, glide time 2.2-3.0 s, sea lane passable. Add a real-speed check: touchdown-to-first-wave ≥ 1.45 s.
- **Follow-up in the same build (route pricing):** with this change four routes reach the target on their own: piazza 0.28 s, canal 0.27, cave ledge 0.27, headland cut 0.30 (were 0.12-0.17). The beach-corner sand cut drops to 0.10-0.13 s. Fix it with a per-pad boost length: in the dash loop (sim.js 516-520) keep the pad object (`onDash = d`), use `k.boostT = Math.max(k.boostT, onDash.time || T.dashTime)` with `k.onDash = !!onDash`, and give the sand-cut pad (line 202) `time: 1.5` (scratch: 0.32 s, 0 hits). The sea-lane gap (0.00-0.12 s) depends on which wave phase the planner meets. Leave it, and price it as an average over entry phases before changing anything.
- **Risks:** corner entries are faster after a boost, so watch camaudit and the keyboard-style lap (scratch: 0 hard hits, 44.4 s). Trick and dash pads also get punchier (wanted). Footage would confirm the onset (13.2 items 3 and 12: a roadside object's growth across a release).

### 3. Chase camera back to the measured MK8 framing (do now; footage refines)
- **Change (game.html 530 and 545):** `dist = 4.9` -> `6.0`, `height = 3.45` -> `3.8` (boost offsets +0.35 / -0.1 unchanged), pitch stays 12.5°, FOV unchanged. **Also change the copies the gates use**, or they keep testing the old camera: `design/camaudit.js` line 15, and `design/softrender2.js` lines 141 (chase defaults) and 149 (botViews).
- **MK8 evidence:** skill 8.1 footage (27 Nov, n = 2-4): kart 13-15 % of the width and 53-87 % of the height, horizon 25-30 %. Measured today (Pip, soft render, vFOV 57°): now **22 % wide, 55-99 % high, bottom wheel at the frame edge**. At 6.0 / 3.8 / 12.5°: **17 %, 56-91 %**, horizon unchanged at ~28.7 % (set by the pitch). Three-way image (now / item 3 / later step): `design/expert_review_camera_2026-11-29.jpg`.
- **Felt:** from the first frame. Road shows below the kart, more of the street ahead is visible on a phone, and the racer reads as a kart in the world, not a sticker over it.
- **Test:** camaudit with the new numbers (scratch): bot 0 clips (2 hidden frames at the glide rings, same as now), left-hugger 3 and right-hugger 4 single-frame grazes (now 2 and 1; all at the glide lip plus one at the cave exit, s 2050). check.sh's gate allows 0-2 grazes on the bot line, which still passes. Framing check: render Pip through `R.chase(s, 0, {dist: 6.0, h: 3.8})` with `shadows:false`, diff with and without the racer, and assert width ≤ 18 % and bottom ≤ 92 %.
- **Risks:** a little less near-field rush. Speed feel stays capped until kart-lengths/s footage (13.2 item 7). The next step to 6.5 / 4.0 / 13° (16 %, 55-88 %, closest to MK8) adds 4 near-plane grazes in the cave for a right-wall hugger (s 2050-2071). Take that step only after footage on 3+ courses (13.2 items 1-2, videos 9, 13, 17) confirms 13-15 %, and add a cave height dip (`height *= 1 - 0.15 * caveL`).

### 4. Rocket start on the phone, with a pre-start rev (do now)
- **Change (game.html):**
  - `readInput`, before line 316: `if (state.phase === 'count' && touchState.drift) accel = true;`. On touch, holding DRIFT during the countdown is the gas, so it revs and rocket-starts.
  - GO block (line 441): add `kart.prevDrift = true;` so a DRIFT held through GO does not hop at 8 m/s and arm a drift on the start straight. Release and press again to drift.
  - Rev feedback while `state.phase === 'count' && state.gasDown` (`rev = 1`), in the engine block (566-571):
    - Engine: `f += rev * (100 + 12 * Math.sin(worldT * 38))` (~6 Hz rev wobble), gain `+ rev * 0.06`, lowpass `+ rev * 1200`.
    - Kart: nose lifts (`pT += rev * 0.03`), and an exhaust puff from `RU.exhausts` on ~30 % of frames.
    - Haptics: `rumble(0.8, 0.5, 120)` on the press. While held, `rumble(0.6, 0.3, 100)` every 0.25 s on pad only (touch gets the single press buzz).
  - Title text (line 70): "Rocket start: press gas (phone: hold DRIFT) just after the 2 appears."
- **MK8 evidence:** skill 4, rocket start on the "2" [NIN-guide]. Skill 8.2: the pre-start rev has a rev sound and the **strongest** rumble. Skill 5: auto-accelerate exists, and the start still has to be skill-based.
- **Felt:** in seconds 0-3, on his phone.
- **Test (stub harness, e.g. stublap-style with a pointerdown on #bDrift):**
  - DRIFT held from count 1.4: at GO `boostT ≥ 1.1` and no 'hop' in the first 30 race ticks.
  - Held from count 2.5: `kart.stall > 0`.
  - No touch: normal start.
  - While revving, the engine frequency target is ≥ 160 Hz (it idles at 70 Hz now).
- **Risks:** none to the sim. Footage would confirm the rev and rumble timing (13.2 item 13).

### 5. Graded rocket start (do now)
- **Change (game.html 442-444):** replace the single window with this table. g = countdown seconds left when gas went down; the "2" shows from g = 2.0.

  | g | Result |
  |---|---|
  | > 2.2 | stall 0.9 s, "TOO EARLY!" (as now), plus an engine sputter (f 50 Hz, lfo 9 Hz) and dark puffs |
  | 2.2-2.0 | normal start (grace) |
  | 2.0-1.6 (on the "2", reaction-time presses) | boost 0.5 s, `lastBoostTier = 1`, "GOOD START" blue |
  | 1.6-1.2 (0.4-0.8 s after the "2") | boost 1.2 s, `lastBoostTier = 2`, "ROCKET START!" orange |
  | 1.2-0.6 | boost 0.5 s, blue, "GOOD START" |
  | ≤ 0.6 | normal start |

  Every boosted start sets `kart.speed = 8` and `boostMul = T.boostMul`.
- **MK8 evidence:** skill 4: "too early stalls; late = smaller boost" [NIN-guide]. Skill 15, "Rocket start feels random": the hint says "just after the 2", yet a press 0.25 s after the 2 (g ≈ 1.75) gets nothing today.
- **Measured with item 2 (scratch):** T1 reached at 2.42 s (perfect), 2.73 s (good), 3.27 s (none), 0 wall hits in all three.
- **Felt:** seconds 0-3. **Test:** a table-driven check of g -> (boostT, stall, callout) at the six band edges.
- **Risks:** the best window shrinks from 0.7 s to 0.4 s. Footage gives MK8's window (13.2 item 13). Until then 0.4 s is ESTIMATE, kept wide for touch latency.

### 6. Race music cues: starts on GO, final-lap sting, callout priority (do now)
- **Change (game.html):**
  - (a) Keep the buffer, `AU.music = { src, g, buf }`, and add `musicRestart(rate)`: stop the looping source, start a new one on the same buffer now, set its playbackRate. In the level line (575) the count level becomes 0, menus stay at 0.22. At GO call `musicRestart(1)` and ramp the gain to 0.34 within 0.03 s, so bar 1 beat 1 lands on GO. If the buffer is still rendering, start it when ready. DEMO is unchanged.
  - (b) On the 'lap' event with `kart.lap === LAPS - 1`, add an original `SFX.finalLap()`: triangle tones F5, A5, C6, F6 at 0 / 0.11 / 0.22 / 0.33 s, each 0.16 s, with the last held 0.55 s, plus a 0.4 s noise swish. Duck the music gain to 0.04 for 1.2 s, then `musicRestart(1.06)` and restore 0.34. Delete the per-frame `playbackRate.setTargetAtTime(fin ? 1.06 : 1, t, 0.5)` (it makes a 1.5 s tape-speed glide).
  - (c) `call(txt, col, dur, pri = 1)`: pri 2 for countdown digits, GO!, the start callouts, LAP n, FINAL LAP!, FINISH! and SPLASH!. A pri-1 call (mini-turbo text, WIPEOUT!) is dropped while a pri-2 call is showing (`callT > 0`). FINAL LAP! turns yellow `#ffd23a`, 1.6 s.
- **MK8 evidence:** skill 8.4: the final lap raises tempo and key (sourced; amounts unsourced). Skill 8.3: Final Lap banner (obs). Race music starting at GO and the final-lap jingle are obs; footage item 18 confirms both. TL rule: callouts at the top.
- **Felt:** (a) at 3.0 s, the band hits on GO after a countdown with only beeps and the rev. (b) At the start of lap 3 (~90 s). (c) Whenever a drift is released within ~1 s of the line.
- **Test:**
  - Stubbed audio: a new BufferSource starts within one frame of GO, and the music gain target is 0 during the count.
  - On the final-lap event the sting is scheduled and the restarted source has playbackRate 1.06.
  - call('LAP 2', ..., 2) then call('MINI-TURBO!', ..., 1) leaves 'LAP 2' on screen.
  - Offline levels: the sting peak sits under the tier chime, and the music stays at -15.9 LUFS × 0.34.
- **Risks:** a restart at GO cuts any menu phrase (intended). Do (a) before item 7 so the stems restart together.

### 7. Music changes at the two section seams (do now)
- **Change (game.html `musicMaker` / `audioInit`):**
  - Render 4 stems of the same 16-bar loop instead of one mix. `sine()` and the bass and drum loops get a target array:
    - R = kick, rim, shaker, bass.
    - C = chord stabs.
    - L = steel-pan lead.
    - H = the lead an octave up (`mf(m + 12)`, amplitude × 0.45).
  - Normalise once: g = 0.89 / peak of the soft-clipped (R+C+L), applied linearly to all four stems (no per-stem clip).
  - Start four looping sources at the same `when`, each into its own gain node, then a shared music lowpass (20 kHz), then `mg`. Add a send from the filter into the existing cave delay. `musicRestart` (item 6) restarts all four at one `when`.
  - Target mixes by `zoneOf` (setTargetAtTime τ 0.35 s; ESTIMATE, tune by ear):

    | Section | Zones | R / C / L / H | Filter and send |
    |---|---|---|---|
    | town | prom, town, piazza, canal | 1 / 1 / 1 / 0 (= today) | open |
    | hills | hill, cliff, headland | 1 / 0.6 / 1 / 0.7 (brighter, climbing) | open |
    | cave | cave | 0.8 / 0 / 0.6 / 0 | lowpass 650 Hz, delay send 0.3 |
    | glide | air | 0.5 / 1 / 1 / 1 (drums thin, top lifts) | open |
    | beach, causeway | beach, causeway | 1 / 1 / 1 / 0.35 | open |

- **MK8 evidence:** skill 8.4: Mount Wario is through-composed and changes at map points. Dolphin Shoals swaps versions, with a splash hiding the crossfade. Tunnels add reverb. Skill 9.3 recipe: change at the two seams.
- **Felt:** first at the canal exit (s 838, **~14.8 s** on lap 1), then the cave (s 1915, ~32.5 s) and the glide (~35.3 s). It can't be felt in the first 5 s, so start the clip at the canal.
- **Test:** offline (extract musicMaker as round 38 did):
  - R+C+L at 1.0 matches the old mix (max abs difference < 0.02, -15.9 ±0.5 LUFS).
  - Each section mix is within ±1.5 LU of town.
  - Stems are sample-identical in length, seam jump ≤ 0.014.
  - Stub run: the stem gain targets switch at s 838 and 1915, and the filter is at 650 Hz in the cave.
  - Render time stays under ~70 ms in slices.
- **Risks:** 4 buffers take ~9.7 MB of Float32 at 22.05 kHz, which is fine. Keep the cave engine echo; music in the same delay may muddy it, so cap the send at 0.3.

### 8. Touch fast-charge at pad parity, with a visible fast-charge cue (do now)
- **Change:**
  - sim.js T: add `touchFast: 0.30`. game.html 315: `fastCharge = Math.abs(steer) > 0.15` -> `> T.touchFast`.
  - sim.js charge block (423-424): add `k.fast = fast;`, and set `k.fast = false` when not drifting.
  - game.html HUD (559): while drifting, `mt.style.opacity = k.fast ? 1 : 0.45` (all devices). On touch, the knob's border takes the next-tier colour while `k.fast`, otherwise white.
- **MK8 evidence:** skill 3.1 (DM): +5/f only while steering **at least halfway** toward the inside, else +2; DX excludes pure diagonals. Skill 5: touch at half deflection. The pad here already needs 0.3 plus 45.5°. With 0.15 on a slider of ~53 px (13 % of a ~412 px-tall landscape screen), 8 px of thumb wobble counts as "steering in". At 0.30 it takes 16 px. That is pad parity, deliberately short of MK8's 0.5 to stay easy on a phone.
- **Felt:** at the first drift (~3.3 s): the bar dims when the thumb sits near centre, which teaches the rule without text.
- **Test:** node, touch-style input with `fastCharge = |steer| > T.touchFast`. Steer 0.20 inward: orange no sooner than 4.2 s (514/2 = 257 f = 4.28 s). Steer 0.35: orange at 1.70 ±0.03 s.
- **Risks:** together with item 1 this is the intended balance: fast sparks when you commit to the turn. If the owner finds drifting harder, fall back to 0.22, not 0.15.

### 9. Drift end rules: 50 % floor, and never lose a charge on take-off (do now)
- **Change (sim.js):**
  - (a) T: add `driftHoldFrac: 0.5`. Line 432: `av < T.driftMinSpeed * 0.6` (4.2 m/s) -> `av < T.driftHoldFrac * T.vmax` (30 m/s). It stays a 'driftCancel' with no boost.
  - (b) Lines 503 and 510 (`if (k.mode === 'drift') { k.mode = 'exit'; k.exitT = 0; }` at crest, humpback and glide launches): first fire the stored tier exactly like a release (`boostT = max(boostT, mtFrames[tier-1]/60)`, `boostMul = T.boostMul`, `lastBoostTier = tier`, `boostFlash = 0.35`, event 'boost'+tier), then go to 'exit'. Today the charge is thrown away silently.
- **MK8 evidence:** skill 3.1 (DM): drifts start at ≥55 % and hold while above 50 %, and WiiU keeps charging in mid-air while the button is held. TL fires the boost on take-off instead of drifting through the air. That is simpler, and it is marked "differs".
- **Where it bites:** the humpback launch comes ~50 m (0.8 s) after the beach corner ends. With item 1, players will hold that corner (2.85 s arc) for purple (2.62 s), so a late release now loses the purple at the end of every lap. The bot was in drift mode at a launch 1-7 times per 3 laps, all at tier 0 (trick hops).
- **Felt:** not in the first 5 s. (a) only when braking hard mid-drift. (b) at the humpback near the end of lap 1 (~44 s).
- **Test:**
  - (a) Tight drift at vmax with brake held: 'driftCancel' within 1 frame of speed falling below 30 m/s, never above it.
  - (b) Hold a tight drift from 2.4 s before the humpback launch: a 'boost3' (or 'boost2') event on the launch frame.
  - The crest-trick tests still pass.
- **Footage** (13.2 items 11 and 14) would show whether MK8 keeps the drift through the air.

### 10. Rival racers (new feature, for the owner to choose later)
- **What:** the other 7 animals from `racers.js` on the grid. Use a **formation governor**, not boosts: each CPU has a target slot and is capped at 0.92-0.97 × vmax when ahead of it (more so near the human). Never faster than the human's top speed, adjustments only off-screen, catch-up through items later (skill 7).
- **Cost note:** the current planner bot runs 11 options × 66 sim steps every frame, about 730 `stepKart` calls per CPU per frame. Seven of those is too heavy for a phone, so CPUs need a cheap racing-line follower (offline-recorded line plus lateral offset) with the planner kept for tests.
- **MK8 evidence:** skill 7: CPUs are held back, not boosted ("formations"); 12-racer GP, 15-to-1 points.
- **Felt:** in second 0 (a grid). It also moves category J from N/A to scored.

---

## 3. Checked and best left alone

| Item | Why leave it |
|---|---|
| Drift entry, hold, exit (τ 0.125 s; 0.55/0.80/0.93; slip 28/33/20°; exit 0.18 s, 2.3° catch) | Matches the footage medians (test.js). |
| Turn rates (grip 0.66; drift 1.14 / 0.78 / 0.42 rad/s) and drift speed cost (95.5 / 97.5 / 99 %) | Inside the DM Lv1-20 range, ≈ Lv12. The neutral/wide split is TL's own design. |
| Boost lengths 30/90/150 f and ×1.10 | Exactly Lv10. Item 1 keeps them; item 2 changes only how fast the speed arrives. |
| Trick (0.16 s window, 0.45 s ×1.30) | MK8 default is 25 f ×1.35; close enough, and the window is unknown. |
| Grass cap 55 %, off-road decel 44 m/s² | Inside DIRT 0.7 / 0.5 / 0.3. |
| Corner 4 "0.50 s run-in" (and corner 21) | A score.js artefact: line 76 credits every S-bend flip with a flat 30 m. These are left-right esses; release plus a 0.14 s hop fits. Don't rebuild the town. |
| Glide being +10 % over vmax (MK8 air is +3 %) | Differs on purpose: a set-line set piece tuned to land and to the wave timing. Item 2 only turns the hold into a 1.1 × vmax floor. |
| Hazards (tram, waves), lap length 2,776 m, 3 laps, lap 1 slower by 1.24 s | Tests prove they are fair. MK8 lap 1 runs 1.1-2.0 s slower. |
| HUD charge bar and speedometer | TL extras (MK8 has neither). The bar teaches the drift on touch; item 8 makes it more useful. The speed text sits under the left thumb on phones, which is harmless. |
| `camS.kick` (set on boosts, never read) | Dead variable, harmless. The boost "kick" is the +5° FOV ease (τ 0.125 s), and with item 2 the speed now arrives with it. Don't add a second kick: MK8's FOV kick is undocumented. |
| Camera spin on hazard hits | Correct already: the camera follows travel, only the kart spins (skill 8.1 sourced rule). |
| Charge paused during the 0.14 s hop | No effect: the drift starts on landing. |
| Respawn 1.3 s, hazard spin 0.85 s keeping 45 % | No MK8 seconds for respawn. The spin is close to 60 + 60 f. |
| Road widths (11-30 kart widths) | Differs on purpose (2× speed, touch). Re-measure only with footage (13.2 item 8). |

## 4. Notes
- **Footage pass (when the PC is online),** in the skill 13.3 study order:
  - videos 2 and 20: orange time on a known MT build (items 1 and 9);
  - videos 9, 13 and 17: framing on 3+ courses (item 3) and boost onset (item 2);
  - input-display videos: the rocket window and rev (items 4 and 5);
  - race audio: music on GO and the final-lap tempo and key (item 6).
- **Scratch evidence:** `/tmp/tlx/simLv10.js`, `simBoost.js`, `v_bg/sim.js` (item 2 with the glide floor), `v_bgr/sim.js` (plus the sand-cut pad), `frame2.js` (racer framing), `kcam/design/camaudit*.js` (camera variants), `rocket.js`, `glide.js`, `boosttrace.js`. These live outside the game folder and may be cleared.
- `node design/score.js` rewrites `design/score_last.json` when run. I ran it once in place on unchanged code (deterministic, same values); all other runs were on copies.

---

## 5. Re-score after changes (29 Nov 2026, after the producer's build of items 1-9)

Checked read-only against the changed files: diffs of sim.js and game.html against my pre-change copies, `node test.js` (66/66), `node stubstart.js` (15/15), score.js on a scratch copy (so `score_last.json` was not touched), the framing render at the new camera, and a sea-lane phase sweep.

| # | Category | Before | Now | Evidence |
|---|---|---|---|---|
| A | Handling | 9 | **9** | Unchanged: yaw 0.66 rad/s, grip radius 87.8 m, 0-90 % in 2.5 s, 0 hard wall hits (bot and keyboard-style). |
| B | Drift and mini-turbo | 6.5 | **8.5** | Tiers at 0.80 / 1.70 / 2.62 s, inside the real DX band. Every tier reaches ×1.09 in 9 f. The drift now ends at 0.495 × vmax under braking. fireDrift() keeps the charge on take-off. Held below 9 by footage: the MT level and the boost onset are DM plus inference, not yet measured. |
| C | Other boosts and hazards | 7 | **8.5** | Graded rocket start works on touch, pad and keys (stub: rocket 1.18 s, good 0.48 s, stall 0.88 s, no hop through GO). A perfect start reaches T1 0.85 s sooner. Dash pads now punch. The 0.4 s best window is still ESTIMATE. |
| D | Camera | 7 | **8** | Pip is 17 % wide and 56-91 % high (MK8 13-15 %, 53-87 %), horizon ~28.7 %, camaudit 0 clips. Capped at 8 until 3+ courses of footage. |
| E | Speed feel and feedback | 7.5 | **8** | The pre-start rev is in (engine 182 Hz in the stub, nose lift, puffs, rumble), and boost speed now lands with the FOV kick. Capped: 60 fps on the phone and kart lengths/s are not measured. |
| F | Course structure and flow | 8 | **8.5** | Routes: piazza 0.28, canal 0.27, cave 0.27, headland 0.30, sand cut 0.32 s. Sea lane, priced over 27 wave phases with a window through the beach corner: **0.35 s faster when timed, 0.06 s slower on average blind** (a real risk/reward choice). score.js's "0.02 s, not a real choice" is the luck of one wave phase. The final lap now changes something. Bot lap 41.3 s. |
| G | Course presentation | 8.5 | **8.5** | The start-line pavement dip is fixed (audit floor mismatches 0). Not yet seen on his phone. |
| H | Audio and music | 7 | **8** | Band comes in on GO, final-lap sting with a duck and a ×1.06 restart, three-act stem mixes (cave muffled with echo), rev. Missing: engine ducking during events (skill 12.1 H; 8.2 "hit: own engine ducked"). Not yet heard on a device. |
| I | HUD, controls, touch, front end | 7.5 | **8.5** | Touch rocket start and fast-charge are at pad parity, callout priority works (stub), and the bar and knob rim show the fast charge. Nit: on a boosted start, "GO!" is replaced in the same frame by the start grade, so it is never seen. |
| J | Race systems | N/A | **N/A** | Not built. |

**Overall: 8.4 / 10** (weighted 799 / 95; was 7.5). There are no categories below 8. **9/10 is still out of reach without footage:** B, C, D and E carry footage caps. With footage confirmation plus the small items below, my estimate is ~8.9-9.0.

### Implemented differently from my spec (none of it matters)
- Cave mix is 1 / 0 / 0.8 / 0 instead of 0.8 / 0 / 0.6 / 0, level-matched (-0.8 dB from town). Better than my numbers.
- The H stem has the 2nd and 4th partials only (my spec's octave-up lead without its 3rd partial). Fine.
- Stems are linear, so the town mix is +0.22 dB RMS and peaks at 1.06 before the 0.34 × 0.55 downstream gain. No clipping, accepted.
- `camS.kick = 1` is still set at GO (dead variable, harmless).
- The touch test's 1.833 s is measured from drift start; it equals 1.70 s from landing, so it is consistent.

### Still to change (ranked)
1. **Footage pass (needs footage).** It decides the remaining caps:
   - MT level from a known build (videos 2 and 20);
   - boost onset and FOV (13.2 items 3 and 12);
   - framing on 3+ courses: if 13-15 % holds, step to 6.5 / 4.0 / 13° with a cave height dip of `height *= 1 - 0.15 * caveL`;
   - kart lengths/s (item 7), the rocket window (item 13), music on GO and the final-lap tempo and key (item 18).
2. **Engine ducking (do now, small).** Multiply the engine gain by 0.5 (-6 dB) for the 1.2 s sting (`AU.duckT > 0`) and for 0.6 s after 'wave', 'tram' and 'splash' (SFX stays full). Test in stubstart: the engine gain target is ≤ 0.5 × normal while ducked.
3. **Let "GO!" be seen on a boosted start (do now, tiny).** Show GO! as now and send the start grade 0.35 s later, via a pending call that render() fires. Stub: callAtGo == "GO!", then "ROCKET START!" by +0.4 s.
4. **score.js: price the sea lane over wave phases (tooling).** Replace the single planner run with a sweep over entry phases (timed-clean gain and blind average), as in `/tmp/tlx/sealane2.js`. **Do not add a third sea-lane pad.** Tested: the timed gain rises to 0.48 s, but blind runs then average 0.32 s *faster* than inland, so the risk disappears.
5. **Owner checks on his phone, with a clip with sound:** 60 fps with the camera farther back, the rev and rocket start on touch, and the music on GO, at the seams and on the final lap.
6. **Rival racers (new feature, owner's choice):** as item 10 above.
