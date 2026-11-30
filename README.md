# Echolocation

A 2D stealth platformer in a cavern that is completely black.
Sound is the only light.
Each landing, pulse and pebble sends a sonar wave.
Your steps make no sound.
The wave draws the cavern in wet ink for approximately 4 seconds, then the ink dries and goes dark.
Blind hunters, the Acoustophobes, hear the same waves.

The design is in [the game design document](docs/game-design-document.pdf).

## Play

Run these commands:

```bash
pnpm install
pnpm dev
```

Then open the address that Vite shows, and select a stage.

| Action       | Keyboard and mouse                                                                              | Touch                                                      | Sonar radius            |
| ------------ | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------- |
| Move         | `A` and `D`, or the arrow keys                                                                  | The left joystick                                          | Silent                  |
| Jump         | `W` or the up arrow                                                                             | `JUMP`                                                     | 140 to 330 px on land   |
| Tap pulse    | Tap `Space`, `E` or the left button                                                             | Tap `PULSE`                                                | 210 px                  |
| Charged clap | Hold `Space`, `E` or the left button                                                            | Hold `PULSE`                                               | 210 to 650 px           |
| Pebble       | Hold `F` and aim with the arrows or WASD, or hold the right button and point. Release to throw. | Hold `PEBBLE` and aim with the joystick. Release to throw. | 90 to 330 px per bounce |

While you aim a pebble, you stand still and a dotted arc shows its path to the first bounce.
Velvet Moss absorbs landings and pebbles.
A clap or a pebble makes a Resonance Chime pulse for 8 seconds.
An Acoustophobe charges the origin of a sound, not your position.
A hunter on patrol does not notice you, thus you can walk silently through it.
If a hunter that charges or searches touches you, you die.

A rolling eye clatters as it rolls along its floor, and each clatter lights the cave around it.
The eye does not see you or hear you, but if it touches you, you die.
On Velvet Moss its clatter stops, thus it rolls in the dark.

## Art styles

Select an art style on the menu, or press `V` during the game.
The game keeps your choice for the next visit.

- **Wet ink** is the original look: white ink on a black void.
- **Neon** draws glowing tubes of light on deep purple.
- **Chalk** draws dusty lines on a slate board.
- **Phosphor** is a green sonar screen with afterglow and scanlines.
- **Sumi-e** draws black brush ink on parchment.
- **Pixel** draws the cave at low resolution with a small palette.

The art style changes only the picture.
The game, the sounds and the acoustic contract stay the same.

## Stages

1. **The Hollow**: taps and claps, jumps, arches that send echoes back, and crimson spike pits.
2. **Velvet Silence**: moss bridges, pebbles, and a gauntlet under Resonance Chimes.
3. **The Listener**: patrols of Acoustophobes, moss catwalks above them, and pebble lures.
4. **The Rolling Dark**: rolling eyes to jump, an eye that goes dark on moss, and two eyes under a moss catwalk.

## Endless descent

Select **Endless descent** to play caverns that the game makes from a seed.
Each exit takes you one depth deeper, into a new cavern.
Deeper caverns are longer, with wider gaps, more chime gauntlets and more hunters.
The seed shows on the screen and in the address.
To play a cavern again, or to give it to a friend, open the address with the same `?seed=`.

Select **Random cavern** to play one cavern from a new seed, at a random depth from 1 to 6.
When you reach its exit, the game goes back to the menu.
The address then holds its seed and depth, for example `?seed=42&depth=3`.
Open that address and select **Shared cavern** to play the same cavern.

The generator builds each cavern from chunks.
The chunks are runs, spike pits, stepping stones, moss bridges and chime gauntlets.
There are also floors with a rolling eye, and hunter corridors with moss catwalks.
Each gap and step stays in the limits of a jump.
A test runs a bot through 144 generated caverns, and the bot must finish each one.

## How the code works

The project starts from [Agentic Dev Vue Starter](https://github.com/heyshadowsmith/agentic-dev-vue-starter).
Its rules apply: read `AGENTS.md` before you change code.

- `src/core/` is the pure game: physics, sonar rays, ink, hunters, pebbles and chimes.
  One function, `stepGame`, moves the game forward 1/60 of a second.
- `src/game/` is the shell: the loop with a fixed time step, the canvas renderer, the input and the Web Audio synthesizer.
  The game has no image or sound file.
- `src/game/sprites/` draws the characters in ink lines.
  The player is a hooded wanderer with a cloak and a scarf.
  The Acoustophobe is an eyeless creature with large ears, a spined back and four thin legs.
- `src/game/audio/` makes each sound with Web Audio.
  A reverb and an echo give the cavern its space.
  Each sound comes from its position, with pan and distance.
  A low drone and water drops fill the silence, and a hum rises while you charge a clap.
- The sounds are musical.
  All tones use one scale, C minor pentatonic, and the notes wait for the next step of a grid at 72 beats a minute.
  Each surface that a wave paints plays a note.
  Stone is a marimba, moss is a soft felt note, a hazard is a sour pair and a chime is glass.
  The nearest surfaces play first and highest, thus the shape of a room gives the melody of its echo.
- Each stage has its own key and mode.
  The Hollow is D Dorian, Velvet Silence is F Lydian, The Listener is E Phrygian and The Rolling Dark is whole tone.
  In the endless descent, each depth drops the key one semitone.
- A score plays with the game and follows the danger.
  When all is calm, glass notes play a slow melody.
  When a hunter or an eye is near, a low heartbeat starts.
  When a hunter charges or searches, a marimba pulse and a shaker join.
  Each jump plays the next note of a short melody.
- The hunters are musical too.
  An alerted hunter screeches a tense chord of bowed strings.
  When the hunter stops its search, the chord resolves into a soft C minor chord.
- `src/views/HomeView.vue` shows the canvas, the stage menu, the display and the touch controls.

## The acoustic contract

[urn-forge](https://github.com/heyshadowsmith/urn-forge) checks the acoustic rules of the design.
`contract/domain.manifest.yaml` states them, for example the radius of each sound and the ink color of each material.
`contract/features/` holds the Gherkin scenarios that cover each rule.

The game uses each rule through the generated harness, `runOperation`.
The harness checks each input and each answer at run time.
A broken rule shows as a contract violation on the screen.

Run these commands to check the contract:

```bash
pnpm contract:compile  # write src/core/contract/domain.generated.ts again
pnpm check:contract    # urn-forge verify: gates 1 to 4
pnpm test:contract     # urn-forge test: the scenarios
```

urn-forge is not on npm yet.
`vendor/urn-forge-0.3.0.tgz` is a package of urn-forge 0.3.0.
To update it, run `npm run pack:tarball` in urn-forge, and copy the new file to `vendor/`.
