# Turbo Loop roadmap (agreed 29 Nov 2026)

Order of work. Ask the owner before any design change; do only what is asked.

1. **Gull Cove track, round 46** (in progress): rebuild the middle third (hill, clifftop, headland with the sea and
   lighthouse in view), fast flowing bends, one tightening corner, a rise into the piazza, a dive into the cave
   (height from terrain only, never bumpers or add-on ramps), coin lines (25-45 per lap).
2. **Finish driving, handling and track** against MK8 footage (RESEARCH.md). Still to measure: wall-hit speed loss
   (needs a full-screen 60 fps clip with a wall hit).
2b. **Cast and tracks (agreed 29-30 Nov):** eight original animal action heroes (racers.js, RACERS.md) with racer select
   (round 47). **Eight tracks, one per hero**: Gull Cove becomes **Knockout Cove**, Haymaker's fight-night track (same layout,
   new dressing, new music, round 48). The other seven tracks are built later, when the owner says so.
3. **Items** (done, round 50, 30 Nov 2026: ten original items, two slots, `items.js` + `itemart.js`, `ITEMS.md`; re-skinned as dinosaur items in round 53, 1 Dec 2026): original items, named by role. **Every item outcome is decided in one place (the race host)**: who gets
   which item, hits, spins, shields. A single-player race is a race where your own device is the host. This is what lets
   online play be added without rebuilding items.
4. **Custom racers** from the owner's Tripo models, whenever they are ready (RACERS.md: whole kart + racer, GLB).
5. **Website**: GitHub Pages, public repo `stephenweir-maker/turbo-loop`, built by `node tools/site.js` into `docs/`.
   Add to Home Screen gives an app icon and full screen (iPhone: Share > Add to Home Screen; Android: menu > Install).
   The claude.ai artifact stays too; every release goes to both.
6. **Online racing with friends** (iPhone and Android, browser only, nothing to install):
   - One player hosts; their device runs the race, the CPU rivals and every item and bump decision.
   - Friends join with a 4-letter room code or a QR code; lobby, racer pick, ready-up and results all work with taps.
   - Phones connect directly (WebRTC) through a free public matchmaking service (PeerJS), no paid server.
   - Each phone drives its own kart with no steering lag and sends its state about 20 times a second; other karts are
     drawn smoothly a fraction of a second behind (interpolation). The host decides bumps, item hits and finishing order.
   - CPU rivals fill empty places. If a friend drops out, the race carries on with a CPU in their place.
   - Some networks cannot connect directly and need a relay (TURN) server: free tiers exist but need the owner to sign up
     himself (no keys or passwords handled by the AI).
   - Testing: 2-4 players simulated with added lag, jitter and lost messages first, then a real race with a friend.
   - Only works on the website version: the artifact page cannot connect to outside services.
   **Live since 29 Nov 2026:** https://stephenweir-maker.github.io/turbo-loop/ (first push 29 Nov = the course before round 46; round 46 pushed the same evening).
   Release steps: `check.sh` (or `node tools/check.js`) prints ALL CHECKS OK, publish the artifact, then
   `/home/claude/export_repo.sh` (clean copy + `tools/site.js` + checks again), commit, push to `main`; Pages rebuilds `docs/`.
7. **Hand over to Gemini / Antigravity** when the game is complete: AGENTS.md + GEMINI.md (Antigravity loads both
   automatically), the MK8 expert as an Antigravity skill in `.agents/skills/`, and Windows-friendly
   `node tools/build.js` / `node tools/check.js` / `node tools/serve.js` (already in place).

## Decided 30 Nov 2026 (evening): the cast becomes dinosaurs
Same heroes, karts, colours, classes, items and track; new bodies and names. Build AFTER round 51 (animations) finishes.

| Was | New name | Dinosaur | Hero type | Kart |
|---|---|---|---|---|
| Haymaker (bobcat) | Jawbreaker | T-rex (tiny arms, huge gloves) | kickboxing champ, default player | Southpaw |
| Major Moss (gorilla) | Major Ridge | Stegosaurus (camo back plates) | jungle commando | Swamp Runner |
| Nova (cheetah) | Clutch | Velociraptor (sleek, feathered) | getaway driver | Ghost Plate |
| Sarge Dunkley (bulldog) | Sarge Noggin | Pachycephalosaurus (police cap on the dome) | street cop | Unit 9 |
| Agent Fennec (fennec fox) | Agent Talon | Troodon (big clever eyes, tux) | secret agent | Black Tie |
| Bristle (wild boar) | Bulwark | Ankylosaurus (armour, club tail) | mercenary leader | Ram Raider |
| Master Thistle (goat) | Master Reed | Parasaurolophus (long head crest) | kung-fu master | Still Water |
| Dusty (bison) | Tri-Horn Tex | Triceratops (hat between the horns) | gunslinger | Tumbleweed |

Also: Knockout Cove posters read "JAWBREAKER, THE CHAMP" with a T-rex in gloves; new home-screen icon; one-liners that
mention the old animals are rewritten; all original cartoon dinosaurs, clear of famous film and cartoon dinosaurs.
Items (round 50) and animations (round 51) are in the private Claude version only until the owner has tried them; the
website still has round 49.

## Build order agreed 30 Nov 2026, 21:20 (owner: "do a really good job with the character designs"; "animated like Crash Team Racing and Mario Kart 8 and 9")
Everything below goes to the private Claude artifact only. The website stays on round 49 until the owner has tried it.

1. **Round 51, animations** (done 30 Nov 2026): kart motion a step towards Mario Kart World, face states, race reactions, two
   tricks per hero, dangles, results podium moment. Reference: design/anim_reference_r51.md. The `face` and `dangles`
   contracts in RACERS.md are what the dinosaur builders must supply.
2. **Round 52, dinosaur cast** (DONE 1 Dec 2026, private build only: racers.js, RACERS.md, RESEARCH.md "Round 52"; Master Reed and
   Tri-Horn Tex were designed from the table because the free image quota had not reset; ids jawbreaker, ridge, clutch, noggin,
   talon, bulwark, reed, tex; old saved picks are mapped). Original brief: (table above). Design targets: design/concepts/concept_*.jpg (AI concept art, free
   Z-Image Turbo). Fix in the build: Major Ridge needs big stegosaurus back plates; Sarge Noggin's cap must sit on top
   of a clearly visible bony dome; Bulwark is a wide, flat, armoured ankylosaurus with a club tail and NO horns (the
   concept came out horned). Still to draw when the free quota resets: Master Reed (Parasaurolophus, red, jade jacket,
   long tube crest, wispy beard) and Tri-Horn Tex (Triceratops, turquoise, hat between the horns, teal bandana, duster).
   Every racer supplies face parts (brows, lids, pupils, jaw) and dangles (tail, crest or feathers, hat brim, coat).
   No logos or badges copied from the concepts. Clear of famous film, game and cartoon dinosaurs. Rewrite one-liners
   that mention the old animals. New home-screen icon (Jawbreaker). At least 4 quality loops per racer, front, behind
   at chase-cam size, and face close-up.
3. **Round 53, dinosaur items** (DONE 1 Dec 2026, private build only: `items.js` names and callouts, `itemart.js`, `game.html`, `ITEMS.md`, RESEARCH.md
   "Round 53"; internal ids kept; race results byte-identical to round 50 for the same seeds; the results screen now hides the race HUD).
   Original brief (same rules, values and odds as ITEMS.md; new look, names, sounds, callouts, icons):
   Homing Glove -> Ptero-Punch (pterodactyl in boxing gloves); Title Shot -> Meteor; Supply Drop -> Nest Drop (giant
   egg hatches two items); Nitro / Triple Nitro -> Lava Nitro / Triple Lava Nitro; Donut -> Tar Pit; Spy Cloak -> Camo
   Scales; Full Charge -> Stampede; Gong Blast -> Crest Call; Tumbleweed -> Boulder; prize boxes -> speckled dinosaur
   eggs in nests. Family-friendly: cartoon puffs and stars, no gore.
4. **Round 54, Knockout Cove goes prehistoric** (DONE 3 Dec 2026, private build only: `world.js`, RESEARCH.md "Round 54"; the volcano stands east-north-east, seen from the start straight but not the clifftop, which looks the other way) (owner chose "Prehistoric fight night"; layout unchanged): stone-and-bone
   town, a giant fossil skeleton arch at the start, a glowing volcano on the horizon, giant ferns and cycads,
   pterodactyls overhead, footprints on the road, amber and fossils in Champion's Cave; the boxing ring, bell, bunting,
   fight-night sky and music stay; posters read "JAWBREAKER, THE CHAMP". Readability, audit and phone load rules as in
   rounds 48-49.
