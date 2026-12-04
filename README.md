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

Then open the address that Vite shows, and select **Endless descent** or **Random cavern**.
To learn each move, select **Tutorial**.
The tutorial is a short cave with a hint for each move, and it shows the hint when you are near the move.
In the tutorial, hunters and spiders do not hear sounds, thus they do not attack.
Select **How to play** in the menu to see all the controls.

| Action       | Keyboard and mouse                                                                              | Touch                                         | Sonar radius            |
| ------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------- |
| Move         | `A` and `D`, or the arrow keys                                                                  | Drag on the left pad                          | Silent                  |
| Jump         | `W` or the up arrow                                                                             | Touch the jump button                         | 140 to 330 px on land   |
| Flap         | Jump again in the air                                                                           | Touch the jump button again in the air        | 180 px                  |
| Tap pulse    | Tap `Space`, `E` or the left button                                                             | Tap or swipe up on the sound pad              | 210 px                  |
| Charged yell | Hold `Space`, `E` or the left button                                                            | Swipe up and hold                             | 210 to 650 px           |
| Pebble       | Hold `F` and aim with the arrows or WASD, or hold the right button and point. Release to throw. | Pull back on the sound pad. Release to throw. | 90 to 330 px per bounce |

The wanderer can flap its moth wings once in the air, after a jump or a fall.
The flap is a smaller second hop, approximately 60% of a jump.
The flap always gives its full hop, even if you release the button quickly.
It makes a soft flutter that paints the cave near you, and a hunter can hear it.
When you land, you can flap again.

Push into a wall in the air to cling to it.
The wanderer grips the wall with both hands, braces one foot on it, and slides down very slowly.
Jump while you slide down a wall to kick up and away from it.
Each kick gives the flap back, thus you can climb between two walls.
A kick taps the wall and sends a small sonar wave, but a kick off Velvet Moss is silent.

Fall onto the top of a creature to stomp it.
The creature dies as if a pebble hit it, and the wanderer bounces up.
A stomp bursts a nest eye into two small eyes.
If a creature touches you from the side or from below, you still die.

While you aim a pebble, you cannot walk, but you can jump and flap.
On a keyboard, press `Space` to jump while you hold `F`, because `W` and the up arrow aim.
A dotted arc shows the path of the pebble to the first bounce.

Velvet Moss absorbs landings and pebbles.
A yell or a pebble makes a Resonance Chime pulse for 8 seconds.
An Acoustophobe charges the origin of a sound, not your position.
A hunter on patrol does not notice you, thus you can walk silently through it.
If a hunter that charges or searches touches you, you die.

A rolling eye clatters as it rolls along its floor, and each clatter lights the cave around it.
The eye does not see you or hear you, but if it touches you, you die.
On Velvet Moss its clatter stops, thus it rolls in the dark.

Deeper down, some eyes are nest eyes.
A nest eye is larger and slower, and small eggs move inside it.
If a pebble hits it, it bursts with a loud cry into two small, fast eyes that roll apart.
A small eye dies when a pebble hits it.

A wall spider clings to the face of a cliff in the deeper climbs, and it crawls slowly up and down.
It is blind, but it hears like a hunter: when a sound reaches it, it rushes along its wall to the height of that sound.
If you touch a spider, you die, thus watch for it before you cling or kick.

Some stone ledges crumble.
A crumbling ledge shows in orange ink, thus you can see it before you step on it.
When you land on one, it cracks with a small sound that paints it, and it falls a moment later.
After a few seconds, it comes back.

When you die, you come back at the last safe ground where you stood.
A crumbling ledge is not safe ground, thus you do not come back on a ledge that falls.
In a room, you come back at your own safe ground if you have one.
If not, you come back beside the partner who is nearest to the exit.

A pebble is also your only weapon.
If a pebble hits a hunter or a rolling eye, the creature dies.
Its death makes a loud cry with a sonar radius of 480 px, and the cave flashes crimson.
Each hunter that hears the cry charges to the place where the creature died.
Thus each death has a cost: it can wake the other hunters in the cave.

## On a phone

The game is made for a phone that you hold upright.
The cave fills the top of the screen, and the controls fill the bottom, under your thumbs.
The controls are a move pad, a sound pad and a jump button.
Drag on the left pad to move.

Touch the jump button to jump, and touch it again in the air to flap.
Hold your finger on the button to jump higher.
Tap or swipe up on the sound pad to pulse, or swipe up and hold to charge a yell.
Pull back on the sound pad to aim a pebble.

The game stops when you go to another app.
The **Menu** button at the top right pauses the game.
From the menu, you can resume, restart the cave, read the controls, or go back to the main menu.
On a keyboard, `Esc` or `P` opens and closes the menu.
To play without the browser bar, select **Play fullscreen**, or add the game to your home screen.

## Endless descent

Select **Endless descent** to play caverns that the game makes from a seed.
Each exit takes you one depth deeper, into a new cavern.
Deeper caverns are longer, and their peaks combine more dangers.
The seed and the depth show on the screen and in the address, for example `?seed=33&depth=3`.
The address changes each time that you go one depth deeper.
To play a cavern again, or to give it to a friend, open the same address and select **Endless descent**.

Select **Random cavern** to play one cavern from a new seed, at a random depth from 1 to 6.
When you reach its exit, the game goes back to the menu.

The generator builds each cavern as a maze of cells, and puts one chunk in each cell.
The chunks are runs, spike pits, stepping stones, moss bridges and chime gauntlets.
There are also floors with a rolling eye, and hunter corridors with moss catwalks.
Chasms and high ledges need a flap.

Three kinds of climbs need wall jumps.
A shaft is a cliff with a stone pillar that hangs near it, and you kick between them to the top.
A tower is a taller shaft, from depth 3.
A well is a shaft over a spike pit, from depth 2, thus a fall is fatal.

From depth 3, a spider can guard the cliff of a climb.
From depth 2, bridges of crumbling ledges cross spike pits, and some stepping stones crumble too.
Each gap and step stays in the limits of a jump, a flap or a wall kick.
A test runs a bot through 144 generated caverns, and the bot must finish each one.

### The maze

The cells of a maze are in rows, and each row is one band of rock and air.
A maze has 4 columns and 2 rows at depth 1.
It gets one more row at depth 3, one more column at depth 4 and one more row at depth 5.

The way from the spawn to the exit goes right along the top row.
Then it drops down a shaft, goes back to the left along the next row, and drops again.
Thus the way turns back after each drop, and the exit is in the bottom row.
The way has as many cells as the cavern has chunks.

The other cells are side branches, and each branch ends in a dead end.
A wall with a door joins two cells in a row.
A shaft with a ladder of small ledges joins two cells in a column.
You can drop down a shaft, or climb back up it from ledge to ledge.
A gap over a shaft is narrow, and a jump crosses it.

Each dead end holds a reward.
The dead end that is the most steps from the spawn holds a storm seed, and each other dead end holds an echo stone.
From depth 3, a maze also has loops, so two ways can lead to one cell.
A loop does not close the last dead end at any time.

A cell on the way holds a chunk from the order below.
In a row that goes to the left, the chunk is a mirror image.
A cell off the way holds a chunk that you can cross in both directions.
This chunk is a run, a moss floor, a chasm, an eye floor, a fork, an echo hall or a cache.
Stairs join the end of each chunk to the floor of its cell, and each step is one jump high.

### The shape of a cavern

Each cavern has a shape, like a piece of music.
The cells on the way to the exit hold its chunks in order.
It opens with a calm chunk, builds up, and reaches one peak before the end.
Then a calm chunk leads to the exit.
The peak is a signature room, and only the peak is one.
New dangers come in order: first alone, and deeper down in combinations.

These rooms can be the peak:

| Room                           | What happens                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------- |
| Hunter corridor, tower or well | The climbs and corridors from before. From depth 3, a well always has a spider   |
| Den                            | A hunter hears the roll of an eye, and follows it away from you                  |
| Bridge                         | Each crack of a crumbling ledge wakes the hunter that waits on the far side      |
| Lure                           | A hunter guards a stone corridor below you, and a pebble behind it pulls it away |
| Echo hall                      | Each sound comes back from across the hall two seconds later                     |
| Dark run                       | The ink of each sound fades almost at once                                       |

### Secrets

A cache hides an echo stone in a nook behind a hollow wall.
A hollow wall shows in a dull gold ink.
Only the ripple of a pebble breaks it.
The pebble strikes the wall, and the wall shakes and cracks for a moment.
Then it shatters into gold shards, and the way is open.

A yell or a tap shows the wall, but the wall stays.
Every few seconds, a hidden echo stone makes a glint and a soft tone that only you hear.
Follow the tone to find the stone.
When you find a stone, it lights the cave near it for a few seconds.
The last stone of a cavern lights the whole cave.
A found stone stacks one more voice on the chords of the cavern, up to four.

A storm seed waits in the dead end that is farthest from the start.
It crackles every few seconds, thus you can find it by ear.
Touch it to pick it up, and it crackles in your hand.
Then throw it with the pebble controls.

The seed bursts when it first hits a surface or a creature, and lightning lights the whole cave for 9 seconds.
While the lightning lasts, you can see each creature, chime and stone.
The bounce of the seed makes a sound, thus the hunters hear where it lands.
At the threshold, the view marks each stone that you missed, and a line shows how many you found.

### Forks, detours and exits

A fork splits the way in two.
A row of stepping stones crosses high above, and an eye rolls along the floor below.
Take the high route, or time the low route.

A detour climbs back over the floor in steps, to a dead end high above the start of the chunk.
An echo stone waits at the dead end.

The first cavern opens to the right.
From depth 2, the exit can also stand on top of a final climb, or at the bottom of a final drop.

### Themes and anchor rooms

Each depth has a theme, in turn: stone, then overgrown, then crystal.
In an overgrown cavern, moss covers the floors of the calm chunks, so they are quiet.
In a crystal cavern, each chunk has a crystal vein high above it.
The ink of crystal lasts for a minute, so a vein stays as a landmark.
Each theme also tints the dark, and gives its cavern a name to match.

From depth 2, the middle chunk of each cavern is an anchor room.
A cathedral is a wide echo hall under a high vault, with three pillars to climb over.
A gallery has three nooks behind hollow walls, and only one of them hides an echo stone.

## How the code works

The project starts from [Agentic Dev Vue Starter](https://github.com/heyshadowsmith/agentic-dev-vue-starter).
Its rules apply: read `AGENTS.md` before you change code.

- `src/core/` is the pure game: physics, sonar rays, ink, hunters, pebbles and chimes.
  One function, `stepGame`, moves the game forward 1/60 of a second.
- `src/game/` is the shell: the loop with a fixed time step, the canvas renderer, the input and the Web Audio synthesizer.
  The game has no image or sound file.
- `src/game/effects.ts`, `src/game/atmosphere.ts` and `src/game/wave-shape.ts` add the atmosphere.
  Ink blooms when it is wet, takes the color of the sound that painted it, and fades with distance.
  Waves stop at walls, dust and water drops catch each wave, and loud sounds show far rock in the fog.
  The cave grows bluer and then more violet as you go deeper.
- `src/game/sprites/` draws the characters in ink lines.
  The player is a wanderer with long ears and the wings of a moth.
  The Acoustophobe is an eyeless creature with large ears, a spined back and four thin legs.
- `src/game/audio/` makes each sound with Web Audio.
  A reverb and an echo give the cavern its space.
  Each sound comes from its position, with pan and distance.
  Water drops fall, and a hum rises while you charge a yell.
- A very slow chord progression in the key of the cavern fills the silence.
  A distant choir sings the chords over a soft bass.
  Each chord lasts two bars and fades slowly into the next.
- The sounds are musical.
  All tones use one scale, C minor pentatonic, and the notes wait for the next step of a grid at 72 beats a minute.
  Each surface that a wave paints plays a note.
  Stone is a kalimba, moss is a soft felt note, a hazard is a sour pair and a chime is glass.
  The echo of a sound rings as one soft chord on the beat, not as a fast run of notes.
- Each cavern has its own key and mode, in minor, Dorian or Phrygian.
  In the endless descent, each depth drops the key one semitone.
- A score plays with the game and follows the danger.
  When all is calm, glass notes play a slow melody.
  When a hunter or an eye is near, a low heartbeat starts.
  When a hunter charges or searches, a marimba pulse and a shaker join.
  Each jump plays the next note of a short melody.
  When you reach the exit, a short, happy melody plays on the harp, in a bright major key on the root of the cavern.
- A struck chime plays a syncopated melody on a plucked harp while it rings.
  Its notes start off the beat, and each note echoes three times, from left to right.
  Each chime has its own melody, in the key of the cavern.
- The hunters are musical too.
  An alerted hunter screeches a tense chord of bowed strings.
  When the hunter stops its search, the chord resolves into a soft C minor chord.
- `src/views/HomeView.vue` shows the canvas, the menu, the display and the touch controls.

## Play together

Up to four devices can play one cavern together.
Each person types a name, and the other devices show that name above their wanderer.
Each player has a seat in the room, and each seat has its color.
All devices show a player in the same color.

One person selects **Play together**, then **Host a game**, and starts to play at once.
While no partner is here, a chip in the corner shows the room code, and a tap copies the link.
The menu also has the code, the number of players and a button that copies the link.

The others open the link, or select **Play together** and type the code.
Each guest takes the first free seat, and starts beside the host in the cavern of the host.
A fifth device gets the message that the room is full.

After a death, a wanderer comes back beside the partner who is nearest to the exit.
That partner must be here and alive, and not at the threshold.
With no such partner, the wanderer comes back at the start.
A level ends when each living partner who is here is at the threshold.

When a guest leaves, the others play on.
When the host leaves, the room ends, and each guest plays on alone.
When the host goes silent, for example while the host switches to another app, the guests wait.
The host keeps the room code while the phone is in the background, and gets it back when the game shows again.
A guest who opens the link while the host is away tries again until the host comes back.

The devices connect directly with WebRTC, through [PeerJS](https://peerjs.com).
They find each other through the free public PeerJS server.
Each guest connects to the host, and the host passes the poses and the sounds of each guest to the other guests.
The host runs the creatures, the ledges and the chimes, and sends a snapshot to each guest 20 times a second.
Each device runs its own wanderer and sends its pose and its sounds to the host.

To test on one computer, run a local PeerJS server and build with `VITE_PEER_HOST` and `VITE_PEER_PORT`.

## The contracts

[urn-forge](https://github.com/heyshadowsmith/urn-forge) checks the rules of the design in seven domains.
Each domain has a folder in `contracts/` with its manifest, for example `contracts/movement/movement.manifest.yaml`.
A manifest states the rules, for example the radius of each sound and the speed of a jump.
The `features/` folder next to each manifest holds the Gherkin scenarios that cover each rule.

The game uses each rule through the generated harness, `runOperation`.
The harness checks each input and each answer at run time.
A broken rule shows as a contract violation on the screen.

Run these commands to check the contract:

```bash
pnpm contract:compile  # write each src/core/contracts/<domain>/<domain>.generated.ts again
pnpm check:contract    # urn-forge verify: gates 1 to 4
pnpm test:contract     # urn-forge test: the scenarios
```

urn-forge is not on npm yet.
`vendor/urn-forge-0.3.0.tgz` is a package of urn-forge 0.3.0.
To update it, run `npm run pack:tarball` in urn-forge, and copy the new file to `vendor/`.
