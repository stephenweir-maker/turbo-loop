# Custom racer models

Put custom racer models here as `<racer id>.glb`, for example `pip.glb`. Then add one line to `CUSTOM_RACERS` in
`game.html`, for example `pip: { file: 'racers/pip.glb' },`. The build copies this folder next to the game.

Racer ids: pip (the player), dash, bruno, marlo, tusk, gilly, rumble, pebble.
Model guidelines, fitting options and how the swap works: see `../RACERS.md` ("Custom racers").
