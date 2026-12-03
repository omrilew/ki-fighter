# Ki Fighter — Dragon Ball Z Story Campaign

Status: Chapter 1 (Saiyan Saga) and Chapter 2 through The Emperor Arrives are playable; see the [story index](STORY_INDEX.md) for what exists today. The rest of this file is the forward-looking outline.

> Fan-game development outline. Dragon Ball characters, locations, and story belong to their respective rights holders. Use original/placeholder assets during development; review licensing before public distribution.

## Game direction
A connected-world, cartoon-style (chunky toon art, see [AGENTS.md](../AGENTS.md)) action RPG that retells the main Dragon Ball Z story through exploration, dialogue, training, boss battles, and transformations. Preserve the existing Ki Fighter real-time melee, Ki, dash, flight, Surge, and character progression.

## Chapter 1 — Saiyan Saga
**Opening:** A mysterious warrior lands on Earth and reveals the Saiyan origin of the hero. Players travel between the home village, wilderness, training grounds, and the landing site.

**Quests:** Meet allies; investigate the crash; fight Raditz; train with a mentor; gather allies and supplies; defend Earth against Nappa; duel Vegeta.

**Gameplay milestones:** Dialogue and quest journal, world travel, training challenges, first multi-phase boss, cinematic knockback and Ki beam clashes.

## Chapter 2 — Namek / Frieza Saga
Travel to Namek, explore villages and islands, gather Dragon Balls, evade Frieza's soldiers, confront the Ginyu Force, and face Frieza's escalating forms. Goku and Raditz arrive together after training aboard the gravity ship. Both awaken Super Saiyan after Frieza defeats Vegeta, while Krillin is still alive. Krillin’s later death raises the stakes of the battle and escape.

Keep Dodoria and Zarbon in the campaign as Frieza’s senior field officers. Before the Frieza battles, give Dodoria a pursuit and heavy melee encounter and give Zarbon a duel with a distinct transformation into his bulkier second form. Both characters need directional sprite sets and visible telegraph, attack, recovery, hurt, and defeat animations. Zarbon’s second form needs the same coverage plus a transformation sequence. The relay raid, Guldo interception, and Dodoria’s pursuit at Needle Ridge are playable. Zarbon’s two-phase duel leads to a playable meeting with Vegeta on Western Shoal. Goku and Raditz fight Frieza’s search party on the southern beach while Vegeta moves his hidden Dragon Balls. Their truce continues with Recoome’s Challenge at the landing shore. Vegeta makes the opening strike, then Goku and Raditz fight Recoome and evade his Eraser Gun. The downed scouter warns them that Jeice and Burter are approaching together. In Break the Formation, Goku and Raditz intercept both on Western Shoal while Vegeta protects the cache. Jeice pressures them with Crusher Ball while Burter closes the gap with Blue Hurricane. Jeice gets a signal out before the brothers break the formation, putting Captain Ginyu on their trail. Ginyu takes Goku’s body on Western Shoal. The player controls Goku in Ginyu’s body with Raditz providing cover. Goku intercepts a second Body Change aimed at Raditz to reverse the swap. Vegeta then reports that Dende has reached the Dragon Ball cache. Dende summons Porunga with the seven Dragon Balls and uses two wishes to revive Piccolo and bring him to Namek. Guru dies before Vegeta can receive immortality. Raditz stays with Dende to watch the channel while Goku finds Piccolo on Western Shoal. Piccolo senses Nail across the channel. Goku flies to the cove and defeats the soldier pursuing Nail. Nail joins with Piccolo, whose memories warn them that Frieza has crossed to Western Shoal. Goku returns to stand beside Raditz and Vegeta. On Western Shoal, the brothers drive back first-form Frieza, whose Death Beam can cross the arena. Vegeta calls him out for hiding his strength, and Frieza begins transforming.

Frieza comes to Namek to wish for immortality. His soldiers use scouters to find groups of Namekians while searching for the Dragon Balls. At Moori’s village, Moori destroys scouters and Gohan and Krillin rescue Dende. In the original story Goku arrives during the Ginyu Force fight. Ki Fighter’s early brothers’ landing and shoreline patrol are alternate-story events. Show the village rescue from Gohan and Krillin’s perspective and preserve Moori’s role. [Frieza’s wish](https://en.dragon-ball-official.com/news/01_1819.html) · [Moori’s village](https://en.dragon-ball-official.com/news/01_4332.html) · [Namek story recap](https://en.dragon-ball-official.com/news/01_3864.html)


## Chapter 3 — Android / Cell Saga
Return to an evolving Earth. Investigate android sightings, pursue Androids 17 and 18, train in the Hyperbolic Time Chamber, and participate in the Cell Games. Introduce transformations and stronger team abilities.

## Chapter 4 — Majin Buu Saga
Explore the World Tournament, investigate Babidi, face Majin Vegeta and Buu's forms, train advanced transformations, and conclude with a large-scale final boss encounter.

## Gameplay pillars
- **World:** Connected maps, towns, wilderness, interiors, shortcuts, and story-gated regions.
- **Combat:** Existing strike combos, Ki projectiles and beam, dash, flight and Surge; add telegraphs, guard, beam clashes and phase transitions.
- **Progression:** Character level, stats, unlockable techniques, training rewards and transformation trees.
- **Story:** NPC conversations, quest objectives, journal, cutscenes and boss triggers.
- **Persistence:** Versioned local saves for quest flags, character stats and unlocked regions.
- **Playable cast:** Story-driven character switching with distinct abilities; begin with one fully working character.

## Vertical-slice target: Saiyan Saga prologue
Replace the generic bandit-training fiction with a prologue mission: speak to the village martial-arts mentor, investigate strange fighters in the eastern forest, defeat three scouts, and return to report an incoming threat. Keep the current enemies and combat until dedicated Saiyan assets and boss AI are ready.

### Acceptance criteria
1. Player can travel continuously from village to forest.
2. Mentor interaction starts the prologue quest.
3. Three scouts can be defeated using existing combat.
4. Return interaction completes the quest and awards XP once.
5. Quest and stats survive refresh.
6. Character menu, Ki, dash, flight and mobile controls remain functional.

