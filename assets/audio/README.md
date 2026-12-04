# Game audio

The game ships recorded, CC0-licensed sound: effects in `sfx/`, the hero's
voice in `voice/` and music in `music/`, listed in `audio.json` (paths are
relative to this folder). Every file, its source pack, author and licence is
in [CREDITS.md](CREDITS.md). The synthesised sounds in `ki-audio.js` stay as a
fallback: one plays only when its file is missing or fails to load.

To change a sound, replace the file or point its entry in `audio.json` at
another one. A list picks a random file each time (never the same twice in a
row):

```json
{
  "sfx": {
    "punch": ["sfx/punch-1.mp3", "sfx/punch-2.mp3", "sfx/punch-3.mp3", "sfx/punch-4.mp3"],
    "beam": "sfx/beam-fire.mp3",
    "beamLoop": "sfx/beam-loop.mp3",
    "chargeLoop": "sfx/charge-loop.mp3"
  },
  "voice": {"attack": ["voice/attack-1.mp3", "voice/attack-2.mp3"]},
  "music": {"village": "music/village.mp3"}
}
```

Effect names: blip, select, confirm, denied, quest, pickup, portal, door,
punch, kick, hit, dash, kiBlast, charge (beam charge), beam (beam launch),
hurt, levelUp, transform, and the ones added with the recordings: enemyHit
(a strike lands), kiImpact (a ki blast hits), fall (a KO), land, takeoff
(flight), surge (a power surge while charging ki).
Two loops: `chargeLoop` plays while the ki charge (R) is held, swells with
the charge intensity and fades out on release; `beamLoop` roars for as long as
the beam is held and fades when it ends. Make both seamless loops.
World sounds (batch 3): `stepDirt` and `stepStone` (lists of footsteps, one
per walk bob, on road/indoor floors the stone set), `flightLoop` (wind while
flying; take-off and landing reuse `takeoff` and `land`), `heartbeatLoop`
(below 25% HP), and an `ambience` section with one seamless loop per region:
`countryside`, `coast`, `mountain`, `namek`, `city`. Ambience loops are
decoded on demand (three at most are kept) and follow the effects slider.
Music tracks loop (make them loop cleanly; MP3 padding is skipped). Anything
not listed keeps the built-in sound. Files are decoded at the first tap or key
press, so the first hit plays without delay. Levels: effects about -16 LUFS,
voice about -14 LUFS, music -20 LUFS integrated; the mixer keeps the voice
above the effects and ducks the music under big moments.

The built-in fallback sounds are synthesised in `ki-audio.js`. For previews
or checks, `KiAudio.render(kind, name, seconds)` renders one offline
into an AudioBuffer-style result, e.g. `render('sfx', 'beam', 3)`,
`render('music', 'village', 15)` or `render('charge', null, 3, {hold: 2.4})`.
Voices render the same way: `render('voice', 'attack', 1)`,
`render('voice', 'kamehameha', 3, {full: true})` or
`render('charge', null, 3, {hold: 2.4, voice: true})`.

## Hero voice

Goku's combat voice (kiai shouts, grunts, screams) is recorded: CC0 voice
clips listed in the `voice` section of `audio.json` (see CREDITS.md). The
original formant voice in `ki-audio.js` (with a synthesised "Ka-me-ha-me"
chant) remains as the fallback. A list picks a random file on each play:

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
