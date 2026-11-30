# Turbo Loop racers (original action-hero animal cast, round 47)

Code: `racers.js` (shared kit + 8 builders, primitives only, works in the game and in the soft renderer). `RACER_INFO` holds each
racer's card data (name, animal, hero type, kart, class, main/trim colours); `RACER_LINES` holds the one-liners.
Renders: `node design/studio.js <ids|all> <views>` then `python3 design/racersheet.py turn|review|lineup ...`;
in-game look: `node design/racercam.js <id> <out> <s,...>` (game chase camera on the course, Knockout Cove since round 48);
racer select capture: `NODE_PATH=$(npm root -g) node design/selectshot.js <out.jpg> [id]` (headless Chrome page + soft-rendered preview from `design/selprev.js`).
Game hook: game.html inlines racers.js (`/*RACERS*/`) and builds the player's pick (`buildRacer(PLAYER_ID)`, Haymaker by default) plus the
other seven as CPU rivals. Wheels spin per radius, the steering wheel (with the hands on it) turns with the front wheels, the head turns
towards nearby rivals, boost flames come out of each racer's own pipes. No weapons anywhere: the attitude is in belts, badges, hats,
coats, gadgets and kart parts.

| # | Racer (id) | Animal, type | Class | Kart | Colours (main / trim) | Reads from behind by |
|---|---|---|---|---|---|---|
| 01 | Haymaker (`haymaker`) | bobcat, kickboxing champ (the default player): black fight robe, gold collar and champion's belt, red boxing gloves on the wheel | medium | Southpaw: champion-gold kart, roll cage made as boxing-ring corner posts and ropes (red and blue corners at the back, white at the front), padded red bumper | gold #ffc21f / red #e0262f | tufted black ears with bold white spots, red and blue corner posts, gold plate on the engine |
| 02 | Major Moss (`moss`) | gorilla, jungle commando: olive boonie hat with camo patches, camo vest, face-paint stripes | heavy | Swamp Runner: camo buggy, chunky tyres, front winch with hook, jerrycans, tall swamp exhaust | jungle green #4caa3c / khaki #b9a76a | boonie hat, black roll bar, two olive jerrycans, tall exhaust |
| 03 | Nova (`nova`) | cheetah, getaway driver: pink racing jacket with a high black collar, black driving gloves, tear marks | light | Ghost Plate: long black muscle kart, pink stripes and rims, blower, ducktail, blank number plate, side pipes | pink #ff4fae / black #1e1e26 | spotted head with black-backed ears, pink jacket, blank white plate between red tail lights |
| 04 | Sarge Dunkley (`dunkley`) | bulldog, street cop: peaked cap, light-blue shirt, tie, badge, sergeant stripes, underbite fangs | heavy | Unit 9: boxy blue cruiser kart, white doors with gold badges, push bumper, one red dome light on the trunk, a donut on the hood | blue #2f6fe6 / white | police cap, the red dome light on the trunk, red tail lights |
| 05 | Agent Fennec (`fennec`) | fennec fox, secret agent: tuxedo, violet bow tie, earpiece | light | Black Tie: low violet wedge, black gadget fins with cyan light strips, bow-tie badge, antenna | violet #8f55ea / black #1e1e26 | the huge V of ears, cyan-lit rear fins, antenna |
| 06 | Bristle (`bristle`) | wild boar, mercenary leader: tactical vest with pouches, dog tags, tusks, low bristly mane | medium | Ram Raider: blaze-orange armoured kart, gunmetal side armour with rivets, bull bar, radio whip | orange #ff7f1e / gunmetal #4a4f58 | bristly mane down the head, orange engine box with armour slots, radio whip |
| 07 | Master Thistle (`thistle`) | goat, kung-fu master: jade wrap jacket, gold collar, red sash, thistle-flower pin, long beard | light | Still Water: red lacquer with bamboo rails and bumper, gold still-water ripple emblem, red-and-gold wing on bamboo posts | lacquer red #d8322c / bamboo #d8c873 | curled horns, red-and-gold wing on bamboo posts |
| 08 | Dusty (`dusty`) | bison, gunslinger (no gun): wide-brim hat, duster coat, teal bandana, shaggy hump | heavy | Tumbleweed: turquoise wagon buggy, wooden wagon wheels, buckboard, a tumbleweed strapped on the back | turquoise #1fb8b0 / wood #a8743e | wide-brim hat and hump, tumbleweed, turquoise tailgate |

Scale by class: light 0.92, medium 1.0, heavy 1.1 (class also sets bump mass and radius; no per-racer handling or speed stats).
Budget per racer: 89-99 meshes, 6.5k-9.6k triangles (haymaker 95 / 8240, moss 99 / 9008, nova 96 / 6972, dunkley 90 / 8044,
fennec 89 / 7266, bristle 99 / 6532, thistle 92 / 8804, dusty 99 / 9649). In the race, rivals are merged into a few vertex-coloured meshes.
Main colours are all clearly apart (closest pair: Dunkley blue / Fennec violet, CIE dE 32); none is near-black. The player's minimap
arrow is drawn in the player's racer colour, so it never matches a rival's dot (Haymaker's gold sat next to the old yellow arrow).

**Originality.** No racer copies a film, show or game character. Things kept out on purpose: headbands, ammo belts, eyepatches,
ponchos, cigars, scorpion jackets, anything 007 (no gun, no numbers, no drinks), tiger/crane/mantis/monkey/viper styling, Zootopia
looks (Fennec wears a tux, not a shirt; Nova is not a cop), Sonic looks. Round 47 changes for this: Bristle's crest is a low natural
mane in dark brown with no sunglasses (not a punk mohawk); Nova's jacket has no stripes down the back; Thistle wears jade (not an indigo
or purple robe) with no long drooping eyebrows or moustache; Dusty's bandana is teal with a leather hat band (not red), and he has a
straight stoic mouth instead of a ring.

## Grid order
Front row first, the player starts at the back: moss, nova, dunkley, fennec, bristle, thistle, dusty (Haymaker the player).
When the player picks someone else, that racer leaves the grid and Haymaker takes the freed slot
(e.g. Nova picked: moss, haymaker, dunkley, fennec, bristle, thistle, dusty).

## Racer select
Opens from the title (CHANGE RACER, and RACE on the very first race), and from the results (CHANGE RACER). Eight big cards in each
racer's colours (name, animal and type, class badge, kart name; the trim colour is the card's bottom bar), with a live 3D preview of the
highlighted racer slowly turning plus its first line. Tap a card, then RACE AS <NAME>! (or BACK). Gamepad: d-pad or stick moves,
A (or Start) races, B goes back. Keys: arrows (or WASD), Enter, Esc. The pick is saved in localStorage (`turboloop.racer`, wrapped in
try/catch); after the first pick, RACE on the title uses it straight away. 4 columns in landscape, 2 in portrait; touch targets 48 px
or more. The preview has its own small renderer and scene; each racer's preview is built once and kept. Picking another racer frees
the old kart (geometry and materials), builds the new one with its flames, wheels and head turn, recolours the glider, and rebuilds only
the rival slots that changed (their merged meshes are freed too). Capture: `design/racer_select_r47.jpg` (844x390 and 390x844; the
sandbox has no web fonts, so it shows the system font, which is wider than Baloo 2).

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
- Lines (the first of each is the owner-approved sample):
  - **Haymaker**: "Ding ding! Round two!" / "Fast hands, faster wheels." / "Gloves up, foot down." / "Stay on your toes back there!" / "Champ's out front. Keep up!"
  - **Major Moss**: "Mud's just camouflage that hasn't dried." / "Move out! Double time!" / "Eyes front, recruit!" / "Jungle rules: biggest vine wins." / "You never saw me coming."
  - **Nova**: "Engine's running. Always." / "Blink and I'm gone." / "Clean in, clean out." / "I don't do rear-view mirrors." / "Catch me next time. You won't."
  - **Sarge Dunkley**: "License, registration... and hand over that donut." / "Pull over! ...Kidding. Bye!" / "Not on my watch." / "Keep it under the limit, rookie." / "Stay in your lane, folks."
  - **Agent Fennec**: "Not a scratch. My tie's still straight." / "Pardon me. Coming through." / "Ears up. Target acquired." / "Tuxedo pressed. Rivals passed." / "Mission complete. Home for dinner."
  - **Bristle**: "Plan B. There never was a Plan A." / "Squad, form up! ...Squad?" / "Tusks down. Full charge!" / "Contract says I win." / "Bumper to bumper. My favourite."
  - **Master Thistle**: "The road bends. So do I." / "Patience is the fastest line." / "A calm wheel turns true." / "Balance first. Speed follows." / "You rush. I arrive."
  - **Dusty**: "Reckon you'll be eating my dust, partner." / "Sun's going down on your lead." / "Mind the tumbleweed, friend." / "Easy now. Plenty of trail left." / "Slow and steady wins the stampede."

## Quality loops (round 47, 29-30 Nov 2026)
Rubric each loop: reads from the front, reads from behind at chase-cam size, the kart has its own identity, no floating or clipping
parts, the class reads, colours distinct across the roster, nothing resembling an existing character.
- Loop 1 (front, back, 3/4, chase, face of all 8, as the previous builder left them): Fennec read as a rabbit (rounded upright ears);
  Dunkley read as a beaver (round muzzle, teeth like buck teeth); Nova's round black ears made a teddy bear; Bristle and Dusty showed
  almost none of their main colour from behind (gunmetal / dark engine boxes); Bristle's crest looked like a punk mohawk (too close to a
  known cartoon warthog); Haymaker and Dusty were over 100 meshes. Fixed: triangular splayed fennec ears; a wide bulldog head with a
  jutting jaw, upward fangs, high nose and frown wrinkle; tawny black-backed cheetah ears and tear marks; orange engine box and lower
  side armour (Bristle); turquoise tailgate (Dusty); low dense mane; meshes trimmed.
- Loop 2 (same views + face close-ups): Nova's tear marks dipped under the face (dashed) and her muzzle was bear-round; Fennec's round
  muzzle read as a dog; Dusty's tumbleweed read as a gold gyroscope. Fixed: tear marks laid on the surface in two segments and a
  narrower muzzle; a long pointed cone muzzle with a pale chin; a faceted brush core inside the tumbleweed.
- Loop 3 (full turnarounds, rear 3/4, chase, faces, then in-game chase on Gull Cove): Dunkley's dome light sat right behind his head and
  read as a red blob on it from the chase cam (moved onto the trunk lid, light bar removed); Dusty's mouth ring read as a nose ring, and
  hat + red bandana leaned towards a famous toy cowboy (straight mouth, teal bandana, leather band); Nova's back stripes and Thistle's
  indigo robe moved away from known looks (no stripes, jade jacket); Haymaker's cheek ruffs looked like headphone pads from the side
  (pointed ruff tufts) and his spotted head read as a cookie in the chase cam (spots removed; bigger black ears with bold white spots,
  which read from behind). All 8 pass the rubric. Sheets: `design/racer01_haymaker_turnaround.jpg` ... `racer08_dusty_turnaround.jpg`,
  `design/racers_lineup.jpg`, `design/haymaker_chase_r47.jpg`.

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
   haymaker (the default player), moss, nova, dunkley, fennec, bristle, thistle or dusty.
2. I add it to the artifact as `racers/<racer id>.glb` and one line to `CUSTOM_RACERS` in `game.html`:
   `haymaker: { file: 'racers/haymaker.glb' },`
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
