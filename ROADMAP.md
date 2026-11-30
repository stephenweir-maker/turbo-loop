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
3. **Items**: original items, named by role. **Every item outcome is decided in one place (the race host)**: who gets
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
