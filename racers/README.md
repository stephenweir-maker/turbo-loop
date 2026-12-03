# Custom racer models

Put custom racer models here as `<racer id>.glb`, for example `jawbreaker.glb`. Then add one line to `CUSTOM_RACERS` in
`game.html`, for example `jawbreaker: { file: 'racers/jawbreaker.glb' },`. The build copies this folder next to the game.

Racer ids: jawbreaker, ridge, clutch, noggin, talon, bulwark, reed, tex (whichever one the player picks drives; the rest are rivals).
Model guidelines, fitting options and how the swap works: see `../RACERS.md` ("Custom racers").
