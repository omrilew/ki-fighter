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
Voices render the same way: `render('voice', 'attack', 1)`,
`render('voice', 'kamehameha', 3, {full: true})` or
`render('charge', null, 3, {hold: 2.4, voice: true})`.

## Hero voice

Goku's combat voice (kiai shouts, grunts, the Kamehameha chant, the
transformation scream) is also synthesised: an original formant voice built
in `ki-audio.js`, no recordings. To use your own voice lines instead, add a
`voice` section to `audio.json`. A list picks a random file on each play:

```json
{
  "voice": {
    "attack": ["voice/hah1.mp3", "voice/hyah.mp3", "voice/tah.mp3"],
    "heavy": "voice/haah.mp3",
    "kiBlast": "voice/ha.mp3",
    "charge": "voice/charge-scream.mp3",
    "kamehameha": "voice/kamehameha.mp3",
    "kamehamehaFire": "voice/haaaa.mp3",
    "transform": "voice/transform-scream.mp3",
    "kaioken": "voice/kaioken.mp3",
    "hurt": ["voice/ugh1.mp3", "voice/ugh2.mp3", "voice/ngh.mp3"],
    "ko": "voice/ko.mp3",
    "dash": "voice/hff.mp3"
  }
}
```

Voice names: `attack` (light hits; roughly 4 in 10 hits get one), `heavy`
(combo finisher, always; falls back to `attack`), `kiBlast`, `charge` (plays
once when a held ki charge starts), `kamehameha` (starts with the beam charge,
which lasts about 0.55 s), `kamehamehaFire` (the "HAAAA!" when the beam fires;
if you give only `kamehameha`, your file is treated as the whole line and no
release shout is added), `transform`, `kaioken`, `hurt`, `ko`, `dash`.
Anything not listed keeps the synthesised voice. Voice lines have cooldowns
and a priority (KO > Kamehameha = transformation > Kaio-ken > hurt > charge >
attacks), so they never stack. Effects dip slightly and music more while the
voice speaks.

Only use recordings you made or have the rights to. Do not add voice clips
ripped from the Dragon Ball games or anime.

This repository is published on GitHub Pages, so files committed here are
public. Keep recordings you don't have the rights to share out of the repo.
