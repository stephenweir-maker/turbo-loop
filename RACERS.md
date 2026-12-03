# Turbo Loop racers (original action-hero dinosaur cast, round 52)

The round 47 animal cast became dinosaurs in round 52 (30 Nov - 1 Dec 2026): same heroes, karts, colours, classes, grid logic, items
and track; new bodies, names and ids. The animal builders are kept in `racers_v3_pre_r52.js`.

Code: `racers.js` (shared kit + shared dinosaur anatomy + 8 builders; works in the game and in the soft renderer). `RACER_INFO` holds
each racer's card data (name, `animal` = the species, hero type, kart, class, main/trim colours); `RACER_LINES` holds the one-liners;
`OLD_RACER_IDS` / `racerId(id)` map a round 47 animal id to its dinosaur.
Renders (round 52, real three.js r128 in headless Chrome, smooth-shaded like the game): `node design/glstudio.js <out.png> review|turn|faces|poses|lineup|behind1 <id>`,
`node design/glstudio.js stats` (meshes, triangles, draw calls, bones), `node design/glstudio.js clip <dir>` (signature moves);
all the sheets: `python3 design/r52_sheets.py [turn] [lineup] [faces] [real]`; the game itself: `node design/r52_realshots.js <dir>` and
`node design/realgl.js <prefix> <seconds> '#demo'`. The older soft-render tools still work (`design/studio.js`, `design/racercam.js`,
`design/r52_chase.js`) but draw flat facets, so judge shapes on the real-engine sheets.
Game hook: game.html inlines racers.js (`/*RACERS*/`) and builds the player's pick (`buildRacer(PLAYER_ID)`, Jawbreaker by default) plus the
other seven as CPU rivals. Wheels spin per radius, the steering wheel turns with the front wheels (the hands stay on it by IK), the head turns
towards nearby rivals, boost flames come out of each racer's own pipes. The whole kart and driver are animated (see "Animations" below).
No weapons anywhere: the attitude is in gloves, badges, hats, coats, gadgets and kart parts.

| # | Racer (id) | Dinosaur, type | Was | Class | Kart | Colours (main / trim) | Reads from behind by |
|---|---|---|---|---|---|---|---|
| 01 | Jawbreaker (`jawbreaker`) | T-rex, kickboxing champ (the default player): orange-gold hide with darker tiger stripes, a big toothy grin, tiny arms in huge red boxing gloves, a red champion's headband tied at the back | Haymaker | medium | Southpaw: champion-gold kart, roll cage made as boxing-ring corner posts and ropes (red and blue corners at the back, white at the front), padded red bumper | gold #ffc21f / red #e0262f | the headband's knot and two flying tails, the thick striped tail rising between the seat bolsters, spines down the neck, the ring ropes |
| 02 | Major Ridge (`ridge`) | Stegosaurus, jungle commando: hunched over the wheel with an arched back, two staggered rows of big khaki plates painted with camo patches (six on the back, four on the tail), four tail spikes, khaki beret, dog tags, a blunt beak | Major Moss | heavy | Swamp Runner: camo buggy, chunky tyres, front winch with hook, jerrycans, tall swamp exhaust | jungle green #4caa3c / khaki #b9a76a | the fan of camo plates down the back and tail, the tail spikes, the beret |
| 03 | Clutch (`clutch`) | Velociraptor, getaway driver: pink with black-tipped feathers, a crest of five feathers fanned across the head, a tail fan of seven, wing feathers on the forearms, black driving jacket with the collar up, teal eyes with lashes | Nova | light | Ghost Plate: long black muscle kart, pink stripes and rims, twin blowers (one each side of the tail), ducktail, blank number plate, side pipes | pink #ff4fae / black #1e1e26 | the pink crest fan with black tips, the tail fan, the blank white plate |
| 04 | Sarge Noggin (`noggin`) | Pachycephalosaurus, street cop: a thick pale bony dome ringed with knobs round the back and sides (and a few on the snout), a small police cap perched on top of the dome, blue uniform shirt, plain star badge, sergeant's bars, a jutting jaw with two blunt teeth | Sarge Dunkley | heavy | Unit 9: boxy blue cruiser kart, white doors with a plain gold star, push bumper, one red dome light on the trunk beside the tail, a donut on the hood | blue #2f6fe6 / white | the pale dome with its ring of knobs and the little cap on top, the red dome light |
| 05 | Agent Talon (`talon`) | Troodon, secret agent: slim, violet, very large golden eyes, three long black-tipped feathers swept back from the crown, a feather tuft on the tail, tuxedo with tails, white shirt, black bow tie, earpiece | Agent Fennec | light | Black Tie: low violet wedge, black gadget fins with cyan light strips, bow-tie badge, antenna | violet #8f55ea / black #1e1e26 | the three-feather crest, the tail tuft, the tuxedo tails with violet lining, cyan-lit fins |
| 06 | Bulwark (`bulwark`) | Ankylosaurus, mercenary leader: wide, low and hunched, three flat bands of bony armour over the back, short spikes along each side, a cap of flat armour over the head (NO horns), armour bands on the tail and a big bone club, a chest rig with pouches | Bristle | medium | Ram Raider: blaze-orange armoured kart, gunmetal side armour with rivets, bull bar, radio whip | orange #ff7f1e / gunmetal #4a4f58 | the grey armoured head and back, side spikes, the banded tail and its pale club |
| 07 | Master Reed (`reed`) | Parasaurolophus, kung-fu master: lacquer red with a cream throat, one long curved tube crest with darker bands sweeping up and back, a flat duck bill, wispy white beard and brows, calm half-closed eyes, jade wrap jacket, gold crossed collar, red sash | Master Thistle | light | Still Water: red lacquer with bamboo rails and bumper, gold still-water ripple emblem, red-and-gold wing on bamboo posts (the tail passes under it) | lacquer red #d8322c / bamboo #d8c873 | the long crest standing far above the head, the red-and-gold wing |
| 08 | Tri-Horn Tex (`tex`) | Triceratops, gunslinger (no gun): a round frill with a pale scalloped rim, two long brow horns and a nose horn, a parrot beak, a cowboy hat sitting between the horns, teal bandana, duster coat with tails over the bench | Dusty | heavy | Tumbleweed: turquoise wagon buggy, wooden wagon wheels, buckboard, a wagon bench, a tumbleweed strapped on a rack at the back | turquoise #1fb8b0 / wood #a8743e | the big round frill with its dark centre and pale rim, horns and hat above it, the tumbleweed |

Scale by class: light 0.92, medium 1.0, heavy 1.1 (class also sets bump mass and radius; no per-racer handling or speed stats).
**Budget per racer (real engine, `node design/glstudio.js stats`):**

| Racer | Meshes = draw calls (player's model) | Triangles | Driver groups (bones of a rival's skinned driver) | Draw calls as a rival (merged) |
|---|---|---|---|---|
| Jawbreaker | 73 | 9,529 | 28 | 7 |
| Major Ridge | 77 | 9,564 | 28 | 8 |
| Clutch | 90 (+1 while the two-finger prop shows) | 8,840 | 35 | 8 |
| Sarge Noggin | 79 (77 drawn; +2 while the donut shows) | 9,872 | 28 | 8 |
| Agent Talon | 84 | 8,906 | 35 | 8 |
| Bulwark | 75 | 9,794 | 26 | 7 |
| Master Reed | 69 | 8,540 | 27 | 7 |
| Tri-Horn Tex | 76 | 10,054 | 31 | 7 |

Round 51 was 91-101 draw calls for the player's model (mean 96.9) and 7-8 per rival: the player's racer now costs 69-90 (mean 77.9; 69-89 drawn at rest, mean 77.5, with the props hidden),
rivals the same 7-8. How: `K.finish` ends with `compact()`, which merges sibling meshes that share a material inside each group (every
moving group is kept, so nothing about the animation changes). Bodies, necks, tails, heads and jaws are lofted meshes with smooth
normals (`K.loft`), plates and feathers are bevelled slabs (`K.slab`).
Main colours are unchanged from round 47 (closest pair: Noggin blue / Talon violet, CIE dE 32); none is near-black. The player's minimap
arrow is drawn in the player's racer colour.

**Originality.** No racer copies a film, show, game or toy dinosaur. Kept out on purpose: a green dinosaur with a red saddle and white
boots; a purple T-rex with a green belly; a green plastic toy T-rex; Land Before Time, Jurassic Park / World, Dinosaur Train and Dino
Crisis looks; and anything like a horned, spike-shelled orange turtle king: Bulwark has NO horns, his armour is flat bands on a
hunched back (no shell rim, nothing pointing up), his spikes are short and only along the sides, and he has no hair or eyebrows of
flame. Jawbreaker is orange-gold with tiger stripes (not green, not purple). Clutch is pink with a jacket; Talon wears a tux (no
scientist or zoo-keeper styling); Tex's bandana is teal with a leather hat band and he carries no gun, holster or badge. No logo,
badge, emblem or text was taken from the concept art (the star on Unit 9 and on Noggin's shirt is a plain five-point star).
**Concepts:** `design/concepts/concept_jawbreaker.jpg`, `concept_clutch.jpg`, `concept_agent_talon.jpg` set the proportions, face and
attitude. Fixed in the build against their concepts: Major Ridge has the stegosaurus plates the concept lacked; Sarge Noggin's cap is
small and sits on top of a clearly visible dome; Bulwark has no horns. Master Reed and Tri-Horn Tex were designed from the brief: the
free image tool's quota was still used up on 30 Nov and 1 Dec, so no concept exists for them.

## Grid order
Front row first, the player starts at the back: ridge, clutch, noggin, talon, bulwark, reed, tex (Jawbreaker the player).
When the player picks someone else, that racer leaves the grid and Jawbreaker takes the freed slot
(e.g. Clutch picked: ridge, jawbreaker, noggin, talon, bulwark, reed, tex).

## Racer select
Opens from the title (CHANGE RACER, and RACE on the very first race), and from the results (CHANGE RACER). Eight big cards in each
racer's colours (name, dinosaur and type, class badge, kart name; the trim colour is the card's bottom bar), with a live 3D preview of the
highlighted racer slowly turning plus its first line. Tap a card, then RACE AS <NAME>! (or BACK). Gamepad: d-pad or stick moves,
A (or Start) races, B goes back. Keys: arrows (or WASD), Enter, Esc. The pick is saved in localStorage (`turboloop.racer`, wrapped in
try/catch); after the first pick, RACE on the title uses it straight away. **A pick saved before round 52 (an animal id) loads as its
dinosaur and is saved again under the new id** (haymaker -> jawbreaker, moss -> ridge, nova -> clutch, dunkley -> noggin, fennec -> talon,
bristle -> bulwark, thistle -> reed, dusty -> tex); an unknown id falls back to Jawbreaker. 4 columns in landscape, 2 in portrait; touch
targets 48 px or more (portrait cards 181 x 118 px at 390 x 844). The preview has its own small renderer and scene; each racer's preview
is built once and kept. Picking another racer frees the old kart (geometry and materials), builds the new one with its flames, wheels
and head turn, recolours the glider, and rebuilds only the rival slots that changed (their merged meshes are freed too).
Capture: `design/racer_select_r52.jpg` (real engine, 844x390 and 390x844; the sandbox has no web fonts, so it shows the system font).

## One-liners
Shown at the top of the screen through the normal callout (`call()`), as `NAME: line` in the racer's main colour with the usual outline,
a little smaller than race callouts so they fit on a phone, 1.8 s on screen.
- Triggers: a rival passes the player (behind to ahead in race place, within 30 m); a rival bumps the player (a `bumpKarts` hit
  involving the player, the same one that plays the knock); the first rival to finish while the player is still racing (the winner
  speaks); the player takes the lead (the player's own racer speaks).
- Rationing: at least 7 s between lines; each racer goes through all its lines (shuffled) before repeating one; never in the countdown,
  the demo or on the results; lowest priority: a line waits while any other callout is up or due (lap, final lap, place, mini-turbo,
  rocket start, wipeout...) and is dropped if it cannot show within its hold time (bump 1 s, pass 1.5 s, lead 2.5 s, win 6 s); any other
  callout replaces a line on screen.
- Lines (the first of each is the owner-approved round 47 sample, kept; **bold = new in round 52**, replacing a line that named the old
  animal or no longer fitted; every other line is the approved round 47 line unchanged):
  - **Jawbreaker**: "Ding ding! Round two!" / **"Short arms, long reach!"** / "Gloves up, foot down." / **"Big bite. Bigger right hook!"** / "Champ's out front. Keep up!"
  - **Major Ridge**: "Mud's just camouflage that hasn't dried." / "Move out! Double time!" / "Eyes front, recruit!" / **"Back plates are standard issue."** / "You never saw me coming."
  - **Clutch**: "Engine's running. Always." / "Blink and I'm gone." / **"Feathers flat, pedal down."** / "I don't do rear-view mirrors." / "Catch me next time. You won't."
  - **Sarge Noggin**: "License, registration... and hand over that donut." / "Pull over! ...Kidding. Bye!" / **"Use your head. I always do."** / "Keep it under the limit, rookie." / "Stay in your lane, folks."
  - **Agent Talon**: "Not a scratch. My tie's still straight." / "Pardon me. Coming through." / **"Eyes sharp. Target acquired."** / "Tuxedo pressed. Rivals passed." / "Mission complete. Home for dinner."
  - **Bulwark**: "Plan B. There never was a Plan A." / "Squad, form up! ...Squad?" / **"Armour up. Full charge!"** / "Contract says I win." / "Bumper to bumper. My favourite."
  - **Master Reed**: "The road bends. So do I." / "Patience is the fastest line." / **"Sixty million years of practice."** / "Balance first. Speed follows." / "You rush. I arrive."
  - **Tri-Horn Tex**: "Reckon you'll be eating my dust, partner." / "Sun's going down on your lead." / "Mind the tumbleweed, friend." / **"Three horns. No waiting."** / "Slow and steady wins the stampede."
- Replaced: "Fast hands, faster wheels." and "Stay on your toes back there!" (Jawbreaker: dinosaur jokes in their place), "Jungle rules: biggest vine wins."
  (a gorilla line), "Clean in, clean out." (to give Clutch a feather line), "Not on my watch." (for the dome joke), "Ears up. Target acquired."
  (fennec ears), "Tusks down. Full charge!" (boar tusks), "A calm wheel turns true." (for the age joke), "Easy now. Plenty of trail left." (for the horn joke).
  All lines are 40 characters or fewer except two of the approved samples (Noggin's first is 50, Tex's first 41).
  No quoted film lines, catchphrases or accent jokes.

## Quality loops (round 52, 30 Nov - 1 Dec 2026)
Rubric each loop (the round 47 rubric plus the round 52 checks): reads from the front; **the species reads from behind at chase-cam size**;
the kart keeps its own identity; no floating or clipping parts (tails, plates and armour against seats, roll cages, wings and wheels; in
the hop, drift lean, both tricks, the signature move, the hit and the slump); the class reads; colours distinct across the roster;
**the face reads at select-card size**; **every face state looks right in a close-up**; nothing resembling an existing character.
Every loop was looked at on the real engine (three.js r128 in headless Chrome, `design/glstudio.js`), all 8 racers each time.
- Loop 1 (first build: front, perspective, side, rear 3/4, back, chase size, behind x3.6, silhouette, face, select preview, each racer):
  eyes too small and too high for the toy look and brows floating above the head; mouths read as flat boxes poking out of the cheeks;
  Jawbreaker's headband tails stuck out sideways like wings; Ridge's plates all one olive and lying flat against a round back; Clutch's
  and Talon's crests a single blade seen edge-on from behind; Bulwark sat upright, so his "flat armoured back" was hidden behind him and
  his head tiles read as spots; Reed's crest lay too flat and long (it reached past the rear wing); Tex's frill was as big as a parasol
  and hid the hat. Fixed: bigger eyes set lower with the brow on the upper lid; mouth interiors cut to each jaw's outline; headband tails
  re-hung; a transverse feather fan for both crests and Clutch's tail; Bulwark rebuilt wide, low and hunched with three armour bands and
  side spikes; Reed's crest raised to sweep up and back; a smaller two-tone frill.
- Loop 2 (line-up, eight "from behind" views, eight face close-ups): the eyelids were squashed spheres that sat on the eyeball like a
  cap of hair and could not close cleanly; flat feather fans collapsed into one blade (their fan angle turned the wrong axis); Ridge's
  plates still read as a bush; Talon's snout was too heavy for a slim troodon; Tex's frill panels looked like eyes from behind. Fixed:
  lids rebuilt as half-sphere caps that turn down over the eye (new `rot` lids in the face contract); the fan axis; Ridge redesigned
  with an arched back so the two staggered rows stand up along it, khaki plates with two camo blotches each; a slimmer snout; a plain
  dark panel on the frill.
- Loop 3 (all eight face states for every racer, 64 close-ups; side and rear 3/4 line-ups): shrunk pupils sank inside the eyeball in the
  scared and dizzy states (white, blind eyes); the lid curve left "angry" and "effort" nearly shut. Fixed: a smaller pupil now moves out
  to the eye's surface; a gentler lid curve (the top half covered at 0.7, shut only in a blink); Bulwark's armour made a solid cap over
  the head and bands over the tail; Ridge's beak made smaller.
- Loop 4 (18 poses per racer: rest, both drift leans, hop crouch and stretch, boost, both tricks, three signature frames, slump, flail,
  dizzy, both dreads, both glances; four large views per racer; the real game: every racer as the player on the grid, 844x390):
  in the camera-facing trick the two hunched racers (Ridge, Bulwark) leaned their heads back over their own tails (they now rear up as
  they turn); Tex's hand reached only his cheek in the hat tip and Clutch's salute stopped at the jaw (arms can now be built longer than
  the reach to the wheel, `len`, so the elbows bend more at rest and the hand reaches the brim or brow; Tex's neck shortened); Tex's coat
  tails were hidden inside the bench (draped over it now) and coat tails swung round to the lap in the turn-round trick (they now hang
  from the hips, which stay with the seat); Noggin's shirt read as black (now a clear uniform blue); Talon was the weakest read from
  behind, a plain violet ball (taller three-feather crest, bigger tail tuft, tuxedo tails with violet lining).
- Loop 5 (the final sheets below, the signature-move clip, the racer select at 844x390 and 390x844, a demo race, a race as Tex and the
  results podium on the real engine): all 8 pass the rubric. Left as they are: see "Not met / open" in RESEARCH.md round 52.
Sheets: `design/racer01_jawbreaker_turnaround.jpg` ... `racer08_tex_turnaround.jpg`, `design/racers_lineup.jpg`,
`design/dino_faces_r52.jpg` (8 racers x 8 states), `design/dino_chase_r52.jpg`, `design/racer_select_r52.jpg`,
`design/dino_realgl_r52.jpg`, clip `design/anim_heroes_r52.mp4`.

## Custom racers (owner's own models, e.g. from Tripo) - whole kart + racer
Any racer can be swapped for a GLB without touching the game code: the physics, camera, boost flames, sparks, dust and (if the model
has the parts) spinning wheels and the head turn keep working. A model goes on its racer whether the player picked that racer or it
is a CPU rival, and it follows the racer when the player changes pick.

**Making the model in Tripo**
- One model of the kart with the character sitting in it, side view roughly kart-shaped (it is scaled to the built-in kart's
  length, so very long or very tall designs look smaller or bigger than the others). Chibi/toy proportions match the game.
- Optional extras that the game uses if they are there: **separate wheel parts** whose names contain "wheel", "tire" or
  "tyre" (they spin and the front ones steer), and a **rig** with a head or neck bone (the head turns towards rivals).
  A single solid mesh works too: it just won't spin its wheels.
- Export **GLB**, about **15-30k triangles** (Tripo's low-poly / face-limit setting), textures **1024** (2048 at most),
  **no Draco compression** (the artifact page can't fetch the decoder).
- Facing doesn't matter much: glTF models face +Z and the game turns them to face forward; the wrong way round is a one-number fix (`yaw: 180`).

**Getting it in the game**
1. Send me the file (attach it in chat, or put it in a folder on the PC and tell me where) and say which racer it replaces:
   jawbreaker (the default player), ridge, clutch, noggin, talon, bulwark, reed or tex. (The round 47 animal ids still work in
   `CUSTOM_RACERS`: haymaker, moss, nova, dunkley, fennec, bristle, thistle, dusty mean the same racers.)
2. I add it to the artifact as `racers/<racer id>.glb` and one line to `CUSTOM_RACERS` in `game.html`:
   `jawbreaker: { file: 'racers/jawbreaker.glb' },`
3. It is fitted automatically: same length as the built-in kart, on the ground, centred. Fine-tune with `scale`, `fit`
   ('length' | 'width' | 'height'), `height` (metres), `yaw` (degrees), `x` / `y` / `z` (metres forward / up / sideways),
   `head` (bone name), `wheels` (a name pattern).
4. Driver only is still possible: `part: 'driver'` seats just the character in the built-in kart (fitted to the built-in driver's height).
5. If a file is missing or broken, that racer keeps its built-in model; `?builtin` on the page URL ignores all custom racers.
6. The racer select preview still shows the built-in racer (the preview has its own small renderer).

**How it works:** `swapModel(racer, model, THREE, cfg)` in `racers.js` (fits the model, hides the built-in meshes except
objects tagged `userData.keep` such as the boost flames, re-pivots separate wheels so they spin about their own centre, finds a
head bone); `loadCustomDrivers()` in `game.html` (loads `GLTFLoader` r128 from jsdelivr only when something is listed, decodes
embedded textures with `createImageBitmap` so no blob: URLs are needed, keeps each loaded model in `customLoaded` and puts it back on
the racer's new build after a racer change). Rivals keep their driver and hands in their own merged meshes so a driver-only swap works on them too.

**Tested 29 Nov** in real three.js r128 on the owner's PC (built-in browser, blank page with an artifact-like CSP):
whole swap with a textured sample vehicle that has separate wheel meshes (Khronos CesiumMilkTruck): fitted to the kart's length
on the ground, built-in meshes hidden, boost flame kept, both wheel parts found and spinning about their own centres (centre
shift 0.000 m); driver-only swap with a rigged sample character (CesiumMan): seated, textured, hands hidden, head turn found on the
neck bone and rotating exactly about the kart's up axis. No CSP violations. Not yet tried inside the real artifact frame (do it
with his first model). The offline soft renderer (`design/softrender2.js`) still draws the built-in racers.

### Puppet racers (round 55, 3 Dec 2026): the owner's rigged 3D Jawbreaker
`CUSTOM_RACERS.jawbreaker = { file: 'racers/jawbreaker.glb', part: 'puppet' }`. The model (made on the owner's PC: TRELLIS.2 in
ComfyUI from the approved anchor picture, rigged in Blender; job log in `D:\GameDev\projects\turbo-loop\jawbreaker\JOB_LOG.md`)
is driven by the built-in Jawbreaker, which stays in the kart hidden and keeps animating exactly as before (`puppetModel` in racers.js,
`U.applyPuppet` called at the end of `RACER_ANIM.apply`):
- torso -> `spine1`, head -> `head`, jaw -> `jaw`, the 3 tail segments -> `tail1..5` (turns relative to rest, in kart space);
- arms: two-bone IK with the model's own arm lengths to the built-in hand target (on the wheel; for moves the built-in
  shoulder-to-hand offset is applied from the model's own shoulder, scaled by arm length); elbows down and out;
- legs: fixed seated pose; tail curled up (6-42 deg per bone) and tapered (the 3D tail is longer than the built-in one);
- eyes (`eye_L/R` groups on the head bone with `lid_`, `pupil_`, `pupilblack_`, `brow_`): blink and lid closure from F[2]/A.blink,
  angry/sad lid tilt and brow tilt from F[0], brow lift F[1] (+ one brow F[8]), pupil size F[3], look up/down F[4], eyes lead the head
  turn, dizzy circles;
- materials turned into Lambert with textures used as-is (the renderer does no sRGB step), colours x1.06;
- fit: head pivot at the built-in head height, hips 0.14 m (model) above the seat; cfg: scale, x/y/z, yaw, jaw (rest, deg), tail
  (array of raise angles), tailScale, lidK, legs, bright, lambert.
The racer select preview gets a second copy of the model. Phone file: 33k triangles, 24 bones, one 1024 texture, 1.75 MB.
Draw calls go down (513 vs 571 on the title view; the built-in player racer is many meshes), triangles +52k (with shadows).
Tools: `GLB=racers/jawbreaker.glb node design/glstudio.js out.png poses|faces jawbreaker`, `BASE=http://127.0.0.1:8080 node
design/r55_closeup.js /tmp/c` (needs `node tools/serve.js`), `BASE=... node design/realgl.js` (realgl now takes BASE so racers/*.glb load).
Clip: `design/jawbreaker3d_r55.mp4` (select screen, countdown, 9 s of racing, game audio).

## Animations (round 51, 30 Nov 2026; poses and face parts refitted to the dinosaurs in round 52)
Owner's brief: "lively but tidier, like MK8", then "animated like Crash Team Racing and Mario Kart 8 and 9 (World)" (`design/anim_reference_r51.md`).
**Purely visual:** everything is driven by the sim's kart state and events (`kart.events`, `speed`, `mode`, `driftDir`, `steer`, `jump`, `vy`,
`boostT`, `spinT`, `trick`, `ground`, `omega`) and by item events; nothing changes physics, items, timings or the race camera. Online play
can run the same engine on each client from the synced kart state.

**Code (all in `racers.js`):** `RACER_POSES` (per-hero data), `RACER_ANIM` (the engine: `create(racer)` once, `event(A, name, kart)` for each
sim event, `step(A, kart, dt, ctx)` every frame, `apply(A, racer)` writes the pose; `react` / `celebrate` for race reactions) and
`skinDriver` (rivals). `game.html` only feeds it: `animTick` (places, passes, threats, chasers, once per sim tick, no allocation),
`animCtx`, the kart-level transform on `kartBody` (player) or the rival's root, puffs, dizzy stars, the results camera.

### What moves (amplitudes and timings)
| Part | What | Numbers |
|---|---|---|
| Kart (body group, never the camera) | hop | crouch 13 % over 0.045 s (frames 1-2), stretch to +16 % by 0.1 s, then a spring (3.4 Hz, damping 0.32) |
| | landing splat | squash 7 % + 1.1 % per m/s of fall speed (8-20 %; a hop lands at 10 %), rebound stretch ~5 %, settled in ~0.4 s |
| | suspension | height spring 2.1 Hz (damping 0.45) and pitch spring 2.4 Hz (0.5), settle in 0.4-0.6 s; kicks from landings, crests (ground curvature), pads, bumpers, walls, hits |
| | per-wheel travel | each wheel group moves against the body's roll/pitch/drop (75 %, max 10 cm): the body sinks onto the outside wheels in a drift; wheels droop 6 cm in the air |
| | lean | drift: 11-13 deg to the outside (cap 14), rear swings out 4 deg; grip turns 4.5 deg (cap 5) |
| | pitch | nose up 3 deg on hard acceleration, down 3 deg under braking; wheelie 7.5 deg for the first 0.3 s of any boost (mini-turbo, rocket/good start, Nitro, pads, trick boost, rings, bumpers); ground cap 8 deg |
| | air | follows the jump arc (x0.8), tucks 5 deg down in the last 0.3 s, never dips the nose or tail into the road, cap 15 deg; on touchdown cut to 2 deg and eased out |
| | countdown | idle shudder (0.35 deg at 23 Hz + 0.2 deg at 31 Hz, 4 mm bob), revving builds (0.4 s) into rocking 2.6 deg at 5.2 Hz, nose up 1.8 deg; a crouch kick and an exhaust puff on every rev (every 0.27 s); CPUs blip and hold the throttle too |
| | hit wobble | spin (unchanged) + a bounce up and a 3 Hz roll wobble (about 4-7 deg); wall scrape / bonk: a roll jolt and a pitch kick |
| Driver | steering | torso leans into the corner 12 deg (drift 11 + 3 by steer; cap 15), head counter-tilts 35 %, head looks into the turn; both arms are two-bone IK to the wheel grips, so the hands turn the wheel |
| | glance back | a kart within 12 m behind: head 105 deg + torso 20 deg over that shoulder for 0.8 s, then 4.5 s rest; the old side look at a kart beside stays |
| | hit | arms flail above the shoulders for 0.6 s (scared face), then a dizzy head circle (10 deg, 1.7 Hz) with 3 stars orbiting the head for 1 s |
| | celebration | the signature move once (0.8 s): your item hit someone, or you overtook into a podium place; at most one every 4 s |
| | tricks | two poses per hero, alternating; the second turns the driver 150 deg to face the camera; the barrel roll stays |
| | results | podium (1st-3rd): the signature move on a loop (0.8 s move + 0.45 s rest); 4th or lower: slump (head down 26 deg, torso forward, sad face, a slow sigh) |
| Face | states | neutral, happy, angry, scared, dizzy, effort, smug (+ sad for the slump); blinks every 2.5-5.5 s |
| | in the race | effort while drifting or revving, smug while boosting, scared in dread / hits / flinches, angry glare, happy grin and celebrations |
| Reactions | rationed | one every 3 s per racer, none in the first 3 s: dread (a Homing Glove within 60 m: look back over the shoulder and cower; a Title Shot: look up, hands up), glare (0.8 s, at the racer who just passed you, within 15 m), grin (0.8 s, after passing someone), flinch (0.4 s, on a wall scrape or bonk) |
| Dangles | springs | each listed group lags the kart's sideways/forward acceleration and the body's bounce, overshoots and settles (default 3.2 Hz, damping 0.3) |

### The pose table (`RACER_POSES`, keyed by racer id)
One row per hero: `tricks: [pose, pose]` (the second faces the camera) and `sig: { dur, keys: [[t, pose], ...] }` (the signature move, keys
eased). `RACER_POSES.default` is used for any id without a row (new racers animate straight away); `RACER_POSES.slump` is shared.
A pose is generic joint targets, never animal parts: `torso [roll, yaw, pitch, lift]` (degrees, metres; roll + = lean right, pitch + = lean
back), `head [yaw, nod, roll]` (yaw + = look left, nod + = up), `L` / `R` hand targets `[anchor, x, y, z]` with anchor `'sh'` (that
shoulder, arm-reach units), `'head'` (head centre, head-radius units) or `'chest'` (chest front, reach units); x forward, y up, z outward
from that hand's side. A pose without `L` or `R` keeps that hand on the wheel. `face` (a state name), `prop: 1` (show the hand prop),
`hat [tilt deg, lift m]`, `tie` (deg). Hand targets are turned into each racer's own driver space once, from its measured shoulders, arm
length, head and chest, so the same row fits a bigger or smaller body.
Round 52 adds `jaw` (0..1: opens the jaw further than the face state does, for a roar or a cheer).
Current rows (round 52, signature move / trick 1 / trick 2 facing the camera):
- **Jawbreaker**: tiny-arm punches, a left jab, a right jab, then both gloves up with a roar / both gloves up / turned round, one glove out.
  His arms reach only 0.27 m, so every target is in his own reach units: the jabs are short and fast, and the big gloves carry the read.
- **Major Ridge**: a crisp salute, hand to the brow, held 0.36 s (was: beats his chest, a gorilla move) / the salute / rears up and
  turns round with both fists up (his hunched back would otherwise lean over his own tail).
- **Clutch**: the cool two-finger salute (the two fingers are a prop) / leans back, one arm out / turned round, pointing.
- **Sarge Noggin**: waves a donut (prop) / "whoa" palms / turned round with the donut held high.
- **Agent Talon**: straightens his bow tie (the tie tilts 18 degrees, then is set straight) / both hands to the lapels / turned round, a
  hand to the earpiece.
- **Bulwark**: rears up for a big roar, jaw fully open (`jaw: 1`), head swinging side to side / fists down, roaring / rears up and
  turns round, arms out, roaring.
- **Master Reed**: a calm bow (22 degrees, hands together; the long crest tips forward with him) / hands together / turned round, one open hand raised.
- **Tri-Horn Tex**: tips his hat: the hand takes the brim between the horns, the hat tilts 20 degrees and lifts 8 cm / one arm
  up / turned round, tipping the hat.

### The contract: what a racer builder provides (all `userData`; every part optional except `kart`)
| Key | What it must be | Used for | If missing |
|---|---|---|---|
| `kart` | the kart group (+x forward, ground at y 0) | - (the host moves the body group above it) | required |
| `wheels[]` | wheel groups with `userData.spin` (spins), `.front`, `.r`, `.y0` (rest height, set by `finish()`) | spin, steer, per-wheel suspension travel | no wheel travel |
| `rig.torso` (= `driver`) | the driver group, pivot at the seat, no rest rotation | lean, twist, bow, slump, lift; its rotation order is set to YXZ | no driver motion |
| `rig.head` (= `head`) | head group under the torso, pivot at the neck; `userData.rest` | look, counter-tilt, nod, dizzy circle; its first mesh gives the head size | no head motion (a custom model's head bone still turns through `applyHead`) |
| `rig.steer` (= `steer`) | the steering-wheel group (turns about its x axis), `userData.base = { x, y, t }` (column position, tilt) | wheel turn, grip points | arms aim at a point ahead |
| `rig.hips` (round 52) | a group under the torso at its pivot (rotation order ZXY) holding the tail and any coat tails | undoes the torso's twist and bow (half of its lean) every frame, so the tail stays in its seat slot when the driver turns round, bows or slumps | the tail would follow the torso |
| `rig.arms[2]` | left (z < 0) then right: `{ side, up, fore, hand, sh, ua, fa, grip }`: upper-arm group at the shoulder (order YZX, mesh along +x), forearm group (order YZX, mesh along +x), hand group at the forearm's end (x = `fa`), shoulder point and segment lengths in driver space, the grip point in steering-wheel space | two-bone IK to the wheel and to pose targets (elbows out and down; may stretch to 1.35x for poses near the head) | that arm does nothing |
| `hands` | a group under the driver holding the arms (a custom driver hides it) | - | - |
| `rig.prop` | a group under a hand, hidden at rest | shown (scale 1 / 0.001) when a pose says `prop: 1` | moves still play, no prop |
| `rig.hat`, `rig.tie` | groups with `userData.rest` | hat tip (tilt + lift), tie straighten | skipped |
| `face.brows[]` | groups with `userData.rest`, `.r` (eye radius), `.s` (side -1/+1), `.tilt` (rest tilt) | tilt and lift per state; smug raises one | skipped |
| `face.lids[]` | groups with `userData.rest`, `.r`, `.k` (rest closure 0..1); round 52: `.rot = 1` marks a half-sphere cap that turns about its z (0.95 rad back = wide open, upright = the top half covered, forward = shut); without it the lid slides down as in round 51 | closure per state, blinks | skipped (no blinks) |
| `face.pupils[]` | groups (iris + pupil + glint) with `userData.rest`, `.r` | scale per state, look ahead of the head turn, dizzy circling | skipped |
| `face.mouth` | a group with `userData.rest` (the mouth across its z, height along y) | width/height per state (negative height = frown), smirk tilt | skipped (the dinosaurs use a jaw and corners instead) |
| `face.jaw` (round 52) | the lower jaw group at its hinge, the jaw along its +x; `userData.rest`, `.open` (radians at fully open), `.k0` (how open at rest, 0..1) | opens by the face state (neutral 0, happy 0.5, angry 0.22, scared 0.8, dizzy 0.4, effort 0.1, smug and sad shut) plus the pose's `jaw` | skipped |
| `face.corners[]` (round 52) | a short line at each corner of the mouth, in its own group with `userData.rest`, `.s` (side) | turn up for a smile, down for a frown, one up for a smirk | skipped |
| `dangles[]` | `{ obj, k (gain), f (Hz), z (damping) }`, obj a group with `userData.rest`; round 52 options: `ax: 'y'` (the sideways lag turns the group about its y: for parts that point backwards, such as tails, tail feathers, headband and coat tails), `sz` and `vs` (signs of the up-down lag) | lag and overshoot (rotation about x or y, and z) | none |
| `rig.fit` | set by `create()` once: shoulders, reach, head centre and radius, chest point | pose targets | measured on first use |
Kit helpers for builders: `K.arms` (`len`: arm length over the shoulder-to-wheel distance, default 1.07; longer arms bend more at the
elbow and reach a hat or a brow), `K.eyes` (makes brows, lids and pupils; `browX` / `browY` place the brow on the lid), `K.jaw`,
`K.corner`, `K.smile` / `K.mouth`, `K.dangle(group, opts)`, `K.tag('hat' | 'tie', group)`, `K.prop(side, build)`, `K.loft` (a smooth
body from cross-sections), `K.slab` (a bevelled plate); the shared anatomy in `dinoParts(K)`: `torso`, `neck`, `tail` (three springy
segments on the hips), `teeth`, `mouthIn`, `nostrils`, `feather`, `plate`, `spines`; `dinoSeat` (a seat with a tail slot, or a low
bench). `K.finish` gathers the parts into `userData`, poses the arms on the wheel, then merges same-material sibling meshes.
Current racers (round 52): brows, lids, pupils, a jaw and mouth corners on all 8; dangles on all 8: a three-segment tail each, plus
Jawbreaker's two headband tails, Ridge's dog tags, Clutch's five crest feathers and tail fan, Talon's three crown feathers, tail tuft
and two tuxedo tails, Reed's beard, Tex's hat brim and two coat tails (3-9 dangles per racer); hats on 3 (Ridge's beret, Noggin's cap,
Tex's hat: only Tex's row tips it); a tie on 1 (Talon); props on 2 (Clutch's two fingers, Noggin's donut).
**Rules for the next builder:** keep every moving part in its own group (never merged into a sibling mesh); hide nothing by default except
props; keep the driver's bones under 48 groups; pivots at the joint (shoulder, elbow, neck, hat band); +x forward everywhere.

### Rivals
`skinDriver` bakes the driver, arms, hands, head, face and props into one skinned mesh per material (lit + unlit): every group under the
driver becomes a bone (26-35 bones in round 52; the limit is 48), each vertex follows its nearest group, so `RACER_ANIM.apply` moves a rival exactly like the player's
racer (checked to 0.1 mm in a trick pose, `test_anim.js`). A rival now costs one draw call fewer than before (7-8, was 8-9). The steering
wheel itself stays in the merged body (its turn is hidden behind the driver from the chase camera). `?noskin` on the page URL falls back
to the old static merge (torso lean only) in case a device draws skinned meshes wrongly. Kart-level motion goes on the rival's root.

### Custom racers (owner GLBs, `CUSTOM_RACERS` / `swapModel`)
- Whole kart + racer: all kart-level motion applies (squash, suspension, lean, pitch, wheelie, air pitch, shudder, wobble, spin), the wheels
  spin as before; the built-in driver stays hidden and is not animated; a head bone (if found) turns, tilts and does the dizzy circle via
  `applyHead`. No arms, face or props.
- Driver only (`part: 'driver'`): the model sits in the driver group, so it leans, twists, bows and slumps with the torso; its head bone
  turns; the built-in arms and face are hidden. Kart motion as above.
- Anything missing is skipped; no errors (`test_anim.js` custom stub, and a racer with no face, no mouth and no lids).

### Checks and images
`test.js` (76 animation and cast checks in `test_anim.js` since round 52: + the jaw, mouth corners, cap lids, Bulwark's roar, tails and
hips, old ids, budgets, lines), `stubstart.js` (7 game-level animation checks). Round 52 images: `design/dino_faces_r52.jpg` (every
state), clip `design/anim_heroes_r52.mp4` (each dinosaur's signature move, real engine, 12 s). Round 51 images (the animal cast):
`design/anim_kart_r51.jpg`, `design/anim_heroes_r51.jpg`, `design/anim_results_r51.jpg`; clips `design/anim_hop_drift_r51.mp4`,
`design/anim_heroes_r51.mp4`.
Tools: `node design/r51_anim.js kart|heroes|clip_hop|clip_heroes <dir>` + `python3 design/r51_sheet.py`, `NODE_PATH=$(npm root -g) node design/r51_results.js [id]`,
`node design/r51_perf.js` (draw calls and THREE objects per frame, before/after).
