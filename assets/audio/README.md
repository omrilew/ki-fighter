# Your own sound files

The game synthesises all music and effects by default. To use your own
recordings instead, put the files in this folder (e.g. `sfx/` and `music/`)
and list them in `audio.json`; paths are relative to this folder.

```json
{
  "sfx": {
    "kiBlast": "sfx/ki-blast.mp3",
    "charge": "sfx/charge.mp3",
    "beam": "sfx/beam.mp3",
    "transform": "sfx/transform.mp3",
    "punch": "sfx/punch.mp3",
    "kick": "sfx/kick.mp3",
    "hurt": "sfx/hurt.mp3"
  },
  "music": {
    "village": "music/village.mp3",
    "coast": "music/coast.mp3",
    "ravine": "music/ravine.mp3",
    "ridge": "music/ridge.mp3",
    "battle": "music/battle.mp3"
  }
}
```

Effect names: blip, select, confirm, denied, quest, pickup, portal, door,
punch, kick, hit, dash, kiBlast, charge, beam, hurt, levelUp, transform.
`chargeLoop` may name a seamless loop for the held ki charge (R); it plays
while the charge is held and fades out on release.
Music tracks loop. Anything not listed keeps the built-in sound.

The built-in sounds are synthesised in `ki-audio.js` (no recordings). For
previews or checks, `KiAudio.render(kind, name, seconds)` renders one offline
into an AudioBuffer-style result, e.g. `render('sfx', 'beam', 3)`,
`render('music', 'village', 15)` or `render('charge', null, 3, {hold: 2.4})`.

This repository is published on GitHub Pages, so files committed here are
public. Keep recordings you don't have the rights to share out of the repo.
