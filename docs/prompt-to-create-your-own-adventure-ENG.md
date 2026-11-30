# CREATE YOUR OWN SCUMM-STYLE GRAPHIC ADVENTURE WITH TyCAPGE

We are going to create a SCUMM-style graphic adventure using the TyCAPGE engine, which you can download from:

- https://github.com/tijuinem/TyCAPGE
- https://sourceforge.net/projects/tycapge/

You can download both and compare the different versions to keep the most up-to-date one.
Create a folder and unpack whatever you need.

---

## ADVENTURE STORY

**Title:** In Search of the Shovel of Destiny

**LogLine:** The adventure is a DEMO in which the protagonist travels through several screens looking for a shovel in order to find a treasure.

**Credits:** Made by Garba in the year 2006. Thanks to everyone who downloads it.

---

## FILE FOLDER

Some graphic files are already created and stored here. The rest are images you will have to create and save in these same folders.

### `public/assets/` — Static assets

| Folder | What it contains |
|---|---|
| `backgrounds/` | Scene backgrounds (`.jpg`/`.png`) + their walkable masks (`*_bm.*`) + lightmaps (`*_light.*`) + parallax layers. |
| `hotspots/` | Sprites of interactive objects in the scene and sprites of NPC/player characters (`.png`, `.gif`). |
| `items/` | Sprites of the playable character for each verb animation and direction (`gilo_wr.gif`, `gilo_pick.gif`, etc.). |
| `objects/` | Inventory object icons (`.png`). You can use a different on-screen object, and when it goes into the inventory it will have a different look. |
| `cursor/` | Animated cursors for each active verb (`m_look.gif`, `m_take.gif`, `m_use.gif`, etc.). |
| `snd/` | Sounds and music in `.ogg`: footsteps, bells, theme tunes, effects. |
| `languages/` | One `.json` file per language with all the game's texts (57 languages available). |

---

## CHARACTERS

The graphic files are named after the characters: `gilo_wr.gif`, `bart_d.gif`, etc.

### Main

| NAME | DESCRIPTION |
|---|---|
| Gilo | Main character. Has all his movements: walk (4 directions), talk, pick up, push, pull, open, close, give, idle, cool. |

### Secondary

| NAME | DESCRIPTION |
|---|---|
| Bart | NPC who can get into action. You can switch the game's control to him (with the verb USE on Bart). He has the same movement sprites as Gilo. He is the only character able to lift the heavy shovel. |
| Garba | NPC with an animated walking movement. Has a branching dialogue tree. He moves and talks. Accepts the "flashlight with batteries" object through the verb GIVE. |

---

## TITLE SCREEN

Background: image `pycapge_tittle.png` (with a fade-in effect on entry and an animated logo pulse).

Three menu buttons:
- **New Game** → launches the cinematic intro and starts the game.
- **Load Game** → opens the save/load menu (5 slots using `localStorage`).
- **Credits** → opens the credits screen with scrolling text and a starry background.

Background music: `sintonia1.ogg` (looped, volume 0.4).

---

## INTRODUCTION (CUTSCENE)

Four consecutive slides. Each lasts 4-5 seconds. It can be skipped with a click or the Space / Enter / Escape key.

| # | Image | Subtitle text | Effect | Music |
|---|---|---|---|---|
| 1 | `avda_paz.jpg` | "Year 2001. The city seemed calm..." | None | Silence |
| 2 | `ayun.jpg` | "But something dark was brewing at the Town Hall." | None | Silence |
| 3 | `darkness-room.jpg` | "Only a hero (or two) could stop it." | None | Silence |
| 4 | `logo_pycapge.png` | (no text) | Zoom out from 1.8x to 1.0x | `sintonia3.ogg` |

When the intro ends, fade-in to **Scene 1 (Avenida de la Paz)**.

---

## SCENE 1 — "Avenida de la Paz"

**Type:** Standard.
**Images:** `avda_paz.jpg` / mask `avda_paz_bm.jpg`
**Perspective (depth scale):** minimum 0.4 (far) / maximum 2.2 (near)
**Initial player spawn:** x=280, y=350
**Footsteps:** `step.ogg` (default floor)
**Music:** No theme of its own (inherits the silence from the intro)
**Message on entry (first time):** Floating demo text to the player.

### Exits

| Direction | Destination | Transition | Spawn at destination |
|---|---|---|---|
| Right (x=740, width 60) | Town Hall | SLIDE_LEFT | x=80, y=390 |
| Left (x=0, width 60) | Panorama | SLIDE_RIGHT | x=1450, y=360 |

### Hotspots — On-screen objects

#### Bell

- **File:** `campana.png` — Static, not animated
- **Position:** x=480, y=200 — The player walks to x=480, y=330
- **Scale:** 0.1
- **Default verb:** LOOK AT

| Verb | Text / Result |
|---|---|
| LOOK AT | "It's a really big bell." |
| OPEN | "It's solid bronze." |
| PUSH | Plays `church-bell.ogg` + "Ding!" |
| PULL | Plays `church-bell.ogg` + "Dooooooong! What a clapper." |
| USE hammer WITH bell | Plays `church-bell.ogg`, then after 600ms plays `medal.ogg`. Text: "The sound resonates twice as loud with magic!". Sets flag `puzzle_campana_resuelto = true`. Removes the hammer from the inventory. |

#### Hammer

- **File:** `martillo.png` — Static
- **Position:** x=450, y=315 — The player walks to x=450, y=330
- **Scale:** 0.08
- **Default verb:** LOOK AT
- **Control flag:** `martillo_recogido` (disappears from the scene when picked up)

| Verb | Text / Result |
|---|---|
| LOOK AT | "Carpenter's hammer." |
| PICK UP | Plays `step.ogg`. Goes into the inventory as `martillo.png` (object/`martillo.png`). Text: "Okay, I'll take it with me." Sets flag `martillo_recogido = true`. |

---

## SCENE 2 — "Town Hall"

**Type:** Standard with lightmap.
**Images:** `ayun.jpg` / mask `ayun_bm.jpg` / lightmap `ayun_light.jpg`
**Perspective:** minimum 0.5 / maximum 1.8
**Spawn (from the Avenue):** x=80, y=390
**Footsteps:** `step_wood.ogg` (wooden floor)
**Music:** No theme of its own.

**Cutscene on first entry:**
1. Wait 1 second.
2. The player walks to the center (x=400, y=450).
3. Turns to face the camera.
4. Wait 0.5 seconds.
5. Text above the player (white): "I was here 25 years ago..."
6. Text above the player (white): "...nothing has changed."
7. Wait 0.5 seconds. End of cutscene.

### Exits

| Direction | Destination | Transition | Spawn at destination |
|---|---|---|---|
| Left (x=0, width 60) | Avenida de la Paz | SLIDE_RIGHT | x=700, y=350 |
| Right (x=740, width 60) | Dark Room | SLIDE_LEFT | x=80, y=360 |

### Hotspots — On-screen objects

#### Old Window

- **Type:** Invisible silhouette (no image, hitbox x=60, y=90, 100×100)
- **The player walks to:** x=110, y=380
- **Default verb:** LOOK AT

| Verb | Text / Result |
|---|---|
| LOOK AT | "It's Mrs. Fletcher's window." |
| OPEN | "It's stuck, it's been painted shut for years." |
| PUSH | "Better not break anything today." |

#### Old Lantern

- **File:** `farol.png` — Static
- **Position:** x=600, y=420
- **Scale:** 0.1
- **Default verb:** PICK UP
- **Control flag:** `farol_recogido`

| Verb | Text / Result |
|---|---|
| LOOK AT | "An AliExpress lantern." |
| PICK UP | Plays `step.ogg`. Goes into the inventory as `farol.png` (object/`farol.png`). Text: "I'll take it with me." Sets `farol_recogido = true`. |

> **Engine note:** Having the lantern (or the flashlight with batteries) in the inventory activates the radial lighting effect in Scene 4 (Dark Room).

#### Bonfire (animated, solid)

- **File:** `hoguera.gif` — 50 frames, speed 50ms, looped
- **Position:** x=675, y=420 — Scale 0.9 — Solid (blocks passage)
- **The player walks to:** x=600, y=420
- **Default verb:** LOOK AT

| Verb | Text / Result |
|---|---|
| LOOK AT | "I blush if I get too close. Palette swap." (red tint effect on the player) |
| OPEN | "I blush if I get too close..." + red tint for 2 seconds |
| CLOSE | "Better I stay away from this." |
| PUSH | "Ouch! It burns!" + red tint for 1.5 seconds |
| PULL | "I can't put out something I don't understand." |
| USE | "It's not a good idea to mess with a bonfire." |

#### Strange Machine (animated, interactive)

- **File:** `animation_demo.png` — 5 frames, speed 200ms, **no automatic loop** (triggered manually)
- **Position:** x=280, y=420 — Scale 0.65 — Solid
- **The player walks to:** x=330, y=410
- **Default verb:** USE

| Verb | Text / Result |
|---|---|
| LOOK AT | "It looks like complex machinery." |
| USE | Plays `medal.ogg`. Plays the animation once. Text: "It works!" |
| PUSH | Plays the animation once. Text: "I give it a little nudge..." |

> **Note:** There is also an identical second machine at position x=520 as a **decorative ambient** element (background layer, no interaction).

---

## SCENE 3 — "Panorama"

**Type:** Wide scene with horizontal scrolling (the background is wider than the screen, the camera follows the player).
**Images:** `panoramica.jpg` / mask `panoramica_bm.jpg`
**Perspective:** minimum 1.8 / maximum 2.1
**Spawn (from the Avenue):** x=1450, y=360
**Footsteps:** `step_rug.ogg`
**Music:** `sintonia2.ogg` (played once, not looped)
**Message on entry (first time):** "This is an example of a screen with horizontal SCROLL" (light yellow, 4 seconds).

### Exits

| Direction | Destination | Transition | Spawn at destination |
|---|---|---|---|
| Right (x=1540, width 60) | Avenida de la Paz | SLIDE_LEFT | x=80, y=350 |

### Hotspots — On-screen objects

#### Trash Can (animated, two states)

- **File:** `trashcan.png` — 2 frames, **no loop** (frame 0 = closed, frame 1 = open)
- **Position:** x=800, y=355 — Scale 0.15 — Solid
- **The player walks to:** x=875, y=365
- **Default verb:** LOOK AT

| Verb | Text / Result |
|---|---|
| LOOK AT | "It's full of garbage." |
| OPEN | Visually changes to frame 1 (open). Text: "Yuck! What a stench." |
| CLOSE | Visually changes to frame 0 (closed). Text: "Better closed." |

#### Flashlight without batteries

- **File:** `linterna_sin_pilas.png` — Static
- **Position:** x=950, y=370 — Scale 0.085
- **Default verb:** PICK UP
- **Control flag:** `linterna_sin_pilas_recogida`

| Verb | Text / Result |
|---|---|
| LOOK AT | "It has no batteries." |
| PICK UP | Plays `step.ogg`. Goes into the inventory. Text: "I'll take it with me." Sets `linterna_sin_pilas_recogida = true`. |

#### Batteries

- **File:** `pilas_linterna.png` — Static
- **Position:** x=1050, y=370 — Scale 0.08
- **Default verb:** PICK UP
- **Control flag:** `pilas_recogidas`

| Verb | Text / Result |
|---|---|
| LOOK AT | "Alkaline batteries." |
| PICK UP | Plays `step.ogg`. They go into the inventory. Text: "Into the pocket they go." Sets `pilas_recogidas = true`. |

#### Heavy Shovel

- **File:** `objects_pala.png` — Static
- **Position:** x=570, y=360 — Scale 0.1
- **Default verb:** PICK UP
- **Control flag:** `pala_recogida`

| Verb | Character | Text / Result |
|---|---|---|
| LOOK AT | Gilo | "It's solid iron. I need Bart." |
| LOOK AT | Bart | "A sturdy shovel. Ideal for my muscles." |
| PICK UP | Gilo | "It's too heavy. I need Bart." — Does not go into the inventory. |
| PICK UP | Bart | Plays `medal.ogg`. Goes into the inventory. Text: "Humpf! It weighs a ton, but I can handle anything." Sets `pala_recogida = true`. |
| USE | Either | "I can't use it here." |
| PUSH | Either | "It's very firmly stuck." |

#### Flying Crow (ambient)

- **File:** `crow8.gif` — 8 frames, 120ms/frame
- **Behavior:** Flies from x=-50, y=110 to x=1700, y=140 at speed 95, in a perpetual loop.
- **Visible name:** "Big Ol' Bird" (only in debug/help mode)
- **No direct interaction.**

#### NPC Bart (if you play as Gilo) / NPC Gilo (if you play as Bart)

The character you are not controlling appears as an NPC at x=200, y=360.

| Verb | NPC Character | Text / Result |
|---|---|---|
| LOOK AT | Bart | "That's my buddy Bart. He looks strong." |
| TALK TO | Bart | "Hey, Bart. What's up?" |
| PUSH | Bart | "Hey! No pushing!" |
| USE | Bart | Switches control to the character Bart. Text: "Now I'm controlling Bart!" Gilo stays in the scene as an NPC. |
| LOOK AT | Gilo | "There's Gilo, lost in thought." |
| TALK TO | Gilo | "Mr. Gilo, have you found anything?" |
| PUSH | Gilo | "Hey! Careful with the whip." |
| USE | Gilo | Switches control back to Gilo. |

#### NPC Garba (with dialogue tree)

- **File:** `garba_tr.gif` — 6 frames, 250ms/frame (walking)
- **Position:** x=1250, y=360 — The player walks to x=1340, y=360
- **Scale:** 0.65
- **Default verb:** TALK TO

| Verb | Text / Result |
|---|---|
| LOOK AT | "What are you looking at? Do I have monkeys on my face?" |
| TALK TO | Opens the dialogue tree (see below). |
| GIVE flashlight with batteries TO Garba | Plays `medal.ogg`. Removes the flashlight from the inventory. Sets `linterna_dada_garba = true`. Text: "Here, Garba, you keep it." |

**Garba's dialogue tree:**

> If the player has the flashlight with batteries in the inventory, an extra option appears at the start.

**Node `start`:**

| Player option | Garba's response | Next node |
|---|---|---|
| *(Only if they have the flashlight)* "Look! I managed to put batteries in the flashlight." | "Great! I knew you were a handyman." | `start` |
| "Hi Garba, what are you doing here?" | "Nothing, dude, just watching time go by. I want a flashlight with batteries." | `quiero_linterna` |
| "Have you seen anything suspicious?" | "Only you running back and forth." | `start` |
| "Talk to you later." | "Alright, see you later." | END |

**Node `quiero_linterna`:**

| Player option | Garba's response | Next node |
|---|---|---|
| "Why do you want a flashlight with batteries?" | "So that you pick up two objects and combine them into one." | `quiero_linterna` |
| "Let's change the subject." | "Okay, go ahead." | `start` |

---

## SCENE 4 — "Dark Room"

**Type:** Dark scene with a radial flashlight effect.
**Images:** `darkness-room.jpg` / mask `darkness-room_bm.jpg`
**Perspective:** minimum 1.75 / maximum 2.2
**Spawn (from the Town Hall):** x=80, y=360
**Footsteps:** `step.ogg`
**Music:** No theme of its own.

**Darkness effect:** The scene is rendered with a circular flashlight effect centered on the player. The vision radius depends on whether the player carries the `farol` or the `linterna_con_pilas` in the inventory. With neither of them, the light radius is very small.

**Message on entry (first time, if the player has no light):** "I can't see a thing! I need light." (white, 3.5 seconds, follows the player).

### Exits

| Direction | Destination | Transition | Spawn at destination |
|---|---|---|---|
| Left (x=0, width 60) | Town Hall | SLIDE_RIGHT | x=700, y=390 |

### Hotspots — On-screen objects

#### Old Map

- **File:** `mapa1.png` — Static
- **Position:** x=400, y=360 — Scale 0.12
- **Default verb:** LOOK AT
- **Control flag:** `tengo_mapa`

| Verb | Text / Result |
|---|---|
| LOOK AT | "A tourist map." |
| PICK UP | Plays `step.ogg`. Goes into the inventory as `mapa1.png`. Text: "I'll take it with me." Sets `tengo_mapa = true`. |

> **Note:** With the map in the inventory, using the verbs USE, OPEN or LOOK AT on it from the inventory opens the **Interactive Travel Map** (see the Map section).

---

## SCENE 5 — "Parallax Forest" (Final scene)

**Type:** Scene with multilayer parallax and auto-scroll.
**Images (layers):**
- Distant background (static sky, factor 0.0): `parallax_far.webp`
- Middle layer / main ground (factor 1.0): `parallax_middle.webp` / mask `parallax_middle_bm.webp`
- Foreground (factor 1.6): `parallax_near.webp`
- Extra decorative layer: `parallax_near2.webp`

**Auto-scroll:** −15 px/s (subtle continuous movement to the left, moving-clouds effect)
**Perspective:** minimum 1.5 / maximum 2.0
**Spawn (from the Map):** x=590, y=370
**Footsteps:** `step_grass.ogg`
**Music:** `fores_bird_pymapge.ogg` (forest/bird ambient sound)
**Message on entry (first time):** "THIS IS THE FINAL SCREEN" (light yellow, 4 seconds).

### Exits

It has no direct exit through screen zones. You arrive here exclusively through the Interactive Map.

### Hotspots — On-screen objects

#### Mark on the ground (The treasure X)

- **File:** `x_the_end.png` — Static
- **Position:** x=620, y=400 — Scale 0.4
- **The player walks to:** x=570, y=400
- **Default verb:** LOOK AT

| Verb | Text / Result |
|---|---|
| LOOK AT | "A giant X painted on the ground. Just like on pirate maps." |
| USE (no object) | "I need something to dig with." |
| PUSH | "The ground is very hard." |
| USE shovel WITH mark | Plays `medal.ogg`. Text: "Crack! I've hit something solid." Sets flag `juego_completado = true` → **triggers the victory sequence** (see Game Ending). |

---

## COMBINATION ACTIONS (CRAFTING)

The following combinations are performed by dragging an inventory object onto another:

| Object A | Object B | Result | Text / Effect |
|---|---|---|---|
| Flashlight without batteries | Batteries | Lit Flashlight (`linterna_con_pilas.png`) | Plays `medal.ogg`. Text: "I combined [name A] with [name B]." Sets `linterna_con_pilas_recogida = true`. |
| Any other pair | — | No result | "That makes no sense." |

---

## INTERACTIVE TRAVEL MAP

Activated by using, opening or looking at the **Old Map** object from the inventory.

Background: `mapa1.jpg`. Five travel pins are displayed:

| Destination | Position on the map | Spawn on arrival |
|---|---|---|
| Dark Room | x=250, y=350 | x=400, y=390 |
| Avenida de la Paz | x=400, y=500 | x=400, y=390 |
| Town Hall | x=200, y=300 | x=435, y=420 |
| Panorama | x=500, y=360 | x=975, y=400 |
| Parallax Forest | x=375, y=250 | x=590, y=370 |

Clicking a pin animates the journey across the map and launches a **ZOOM** transition to the destination scene.

---

## GAME ENDING

When `juego_completado = true` is set (digging at the X with the shovel), the game automatically launches the **ending cutscene**:

| # | Image | Subtitle text | Effect | Music |
|---|---|---|---|---|
| 1 | (to be completed) | "And so, after unearthing the secret..." | None | Silence |
| 2 | (to be completed) | "The city went back to normal." | None | Silence |
| 3 | (to be completed) | "THANKS FOR PLAYING" | Zoom out | `sintonia3.ogg` |

When the ending cutscene finishes, the game returns to the **Title Screen**.

---

## CREDITS

The credits screen scrolls automatically over a black background with stars. It closes with a click or key press.

| Section | Content |
|---|---|
| Title | TyCAPGE |
| Subtitle | Online Classic Adventure Point and Click Game Engine |
| Developed in TypeScript | Ported from PyCAPGE by Garba — www.eduardogarbayo.com |
| Technical support | Project incubator — www.zainder.com |
| Graphics collaboration | www.riojawebs.com |
| Web | TypeScript + HTML5 Canvas 2D — Vite · Tailwind CSS · Howler.js |
| Special thanks | Python Community, Pygame Developers, LucasArts (For inspiration), Chir (Indy Java MAGE) |
| License | GPLv3 · Open Source — (CC) 2024-2026 — Garba, Spain |
| Closing | THANKS FOR PLAYING |

---

## CONTROLS (DESKTOP)

| Input | Action |
|---|---|
| **Left click** | Walk / Execute the selected verb on a hotspot or item |
| **Right click** | Execute the hotspot's main verb directly |
| **Double click on exit** | Instant quick travel (without walking) |
| **Double click on hotspot** | Quick main action |
| **Mouse wheel** | Scroll through dialogue options |
| **Space / Enter** | Skip or clear floating text |
| **F1** | Toggle hint overlay (hotspot and exit rectangles) |
| **F2** | Open Save / Load menu (5 slots) |
| **F3** | Open Settings menu (cursor, text speed, text size, language, sound) |
| **F4** | Toggle full Debug mode (walkmask, hitboxes, coordinates, stats) |
| **Escape** | Cancel verb / Close map or dialogue / Skip cutscene |

---

## GLOBAL GAME FLAGS (`variables.ts`)

| Flag | Initial value | What it controls |
|---|---|---|
| `martillo_recogido` | false | Hides the hammer hotspot once picked up |
| `farol_recogido` | false | Hides the lantern hotspot once picked up |
| `pilas_linterna_recogidas` | false | Hides the batteries hotspot once picked up |
| `linterna_sin_pilas_recogida` | false | Hides the empty flashlight once picked up |
| `linterna_con_pilas_recogida` | false | Set when combining flashlight + batteries |
| `pala_recogida` | false | Hides the shovel hotspot once picked up |
| `tengo_mapa` | false | Hides the map hotspot once picked up |
| `puzzle_campana_resuelto` | false | Set when using the hammer with the bell |
| `intro_ayuntamiento_vista` | false | Prevents repeating the Town Hall cutscene |
| `controlando_gilo` | true | True = Gilo is the player (NPC Gilo hidden) |
| `controlando_bart` | false | False = Bart is an NPC (NPC Bart visible) |
| `juego_completado` | false | Set when digging at the X → launches the ending |

---

## NOTES FOR CREATING YOUR OWN GAME
3. **Graphic assets** go in `public/assets/` in the corresponding subfolder. After running `npm run build` they are copied automatically to `dist/`.
4. **Walkable masks** (`*_bm.*`) are images where white pixels indicate areas the character can walk on. Black areas are obstacles.
5. **Lightmaps** (`*_light.*`) are dark images overlaid on the background to simulate ambient lighting.
6. **A playable character** needs these sprites in `public/assets/items/`: `{prefix}_wd.gif`, `_wl.gif`, `_wr.gif`, `_wu.gif` (walk), `_td.gif`, `_tl.gif`, `_tr.gif`, `_tu.gif` (talk), `_d.gif` (idle), `_pick.gif`, `_push.gif`, `_pull.gif`, `_open.gif`, `_close.gif`, `_give.gif`, `_cool.gif`.
