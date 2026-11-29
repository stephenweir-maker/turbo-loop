# Turbo Loop racers (original animal cast)

Code: `racers.js` (shared kit + 8 builders, primitives only, works in game and soft renderer).
Renders: `node design/studio.js <ids|all> <views>` then `python3 design/racersheet.py turn|review|lineup ...`;
in-game look: `node design/racercam.js <id> <out> <s,...>` (game chase camera on Gull Cove).
Game hook: game.html inlines racers.js (`/*RACERS*/`), builds `buildRacer('pip')`; wheels spin per radius, steering wheel
(with the paws on it) turns with the front wheels, boost flames come out of each racer's own pipes.

| # | Racer | Animal | Class | Kart | Colours (main / trim) | Reads from behind by |
|---|---|---|---|---|---|---|
| 01 | Pip | red panda | all-rounder | Leaflet | coral / teal | round ears, goggle strap, ringed tail, teal wing |
| 02 | Marlo | sea otter | light | Scallop | tangerine / navy | yellow snorkel, flat tail, navy wing |
| 03 | Gilly | seagull | light | Updraft | sky blue / yellow | red backwards cap, blue tail fin |
| 04 | Pebble | penguin | light | Sherbet | pink / cyan | cyan beanie with pom-pom, ice-block engine |
| 05 | Dash | hare | medium | Hop Rod | violet / lime | tall ears (one bent), lime headband |
| 06 | Bruno | brown bear | heavy | Timberline | forest green / amber | round ears, spare tyre, chrome stack |
| 07 | Tusk | walrus | heavy | Big Tug | navy / red | yellow sou'wester, funnel, life ring |
| 08 | Rumble | rhino | heavy | Dozer | hazard yellow / black | white hard hat, roll cage, amber beacon |

Scale by class: light 0.92, medium 1.0, heavy 1.1. Each racer 78-98 meshes, 6.8k-11.4k triangles.

## Quality loops (29 Nov 2026)
Rubric each loop: animal reads from the front, reads from behind at chase-cam size, kart has its own identity,
no floating/clipping parts, class reads, colours distinct across the roster, nothing resembling an existing character.
- Loop 1 (front, chase, side, 3/4 of all 8): Dash ears too thin and headband over the eyes; Tusk read as a bear
  (thin tusks, brown skin); Gilly tail fin looked like a loose sheet; Marlo face patch too small; Rumble horn small.
- Loop 2 (added face close-ups): fixed the above; faces showed Pip's cheeks bulging out, Gilly's beak like a trumpet,
  Bruno worried brows and flat mouth, Marlo thin stick tail, Dash headband floating.
- Loop 3 (full turnarounds + faces): smiles added (Pip, Marlo, Bruno), cheeks tucked, beak flattened with a hooked tip,
  headband hugging the head, thicker otter tail. All 8 pass the rubric. In-game chase render of Pip on Gull Cove reads well.

## Custom racers (owner's own models, e.g. from Tripo) - added 29 Nov 2026, whole kart + racer
The owner will replace the racers with his own Tripo models of the **whole kart and character**. Any racer can be swapped
for a GLB without touching the game code: the physics, camera, boost flames, sparks, dust and (if the model has the parts)
spinning wheels and the head turn keep working.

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
   pip (the player), dash, bruno, marlo, tusk, gilly, rumble or pebble.
2. I add it to the artifact as `racers/<racer id>.glb` and one line to `CUSTOM_RACERS` in `game.html`:
   `pip: { file: 'racers/pip.glb' },`
3. It is fitted automatically: same length as the built-in kart, on the ground, centred. Fine-tune with `scale`, `fit`
   ('length' | 'width' | 'height'), `height` (metres), `yaw` (degrees), `x` / `y` / `z` (metres forward / up / sideways),
   `head` (bone name), `wheels` (a name pattern).
4. Driver only is still possible: `part: 'driver'` seats just the character in the built-in kart (fitted to the built-in driver's height).
5. If a file is missing or broken, that racer keeps its built-in model; `?builtin` on the page URL ignores all custom racers.

**How it works:** `swapModel(racer, model, THREE, cfg)` in `racers.js` (fits the model, hides the built-in meshes except
objects tagged `userData.keep` such as the boost flames, re-pivots separate wheels so they spin about their own centre, finds a
head bone); `loadCustomDrivers()` in `game.html` (loads `GLTFLoader` r128 from jsdelivr only when something is listed, decodes
embedded textures with `createImageBitmap` so no blob: URLs are needed). Rivals keep their driver and hands in their own
merged meshes so a driver-only swap works on them too.

**Tested 29 Nov** in real three.js r128 on the owner's PC (built-in browser, blank page with an artifact-like CSP):
whole swap with a textured sample vehicle that has separate wheel meshes (Khronos CesiumMilkTruck): fitted to the kart's length
on the ground, built-in meshes hidden, boost flame kept, both wheel parts found and spinning about their own centres (centre
shift 0.000 m); driver-only swap with a rigged sample character (CesiumMan): seated, textured, hands hidden, head turn found on the
neck bone and rotating exactly about the kart's up axis. No CSP violations. Not yet tried inside the real artifact frame (do it
with his first model). The offline soft renderer (`design/softrender2.js`) still draws the built-in racers.
