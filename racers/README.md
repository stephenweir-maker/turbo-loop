# Custom racer models

Put custom racer models here as `<racer id>.glb`, for example `haymaker.glb`. Then add one line to `CUSTOM_RACERS` in
`game.html`, for example `haymaker: { file: 'racers/haymaker.glb' },`. The build copies this folder next to the game.

Racer ids: haymaker, moss, nova, dunkley, fennec, bristle, thistle, dusty (whichever one the player picks drives; the rest are rivals).
Model guidelines, fitting options and how the swap works: see `../RACERS.md` ("Custom racers").
