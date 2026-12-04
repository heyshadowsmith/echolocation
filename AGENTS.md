# Agent Notes

## ui-sdk

Before you use ui-sdk, follow the `ui-sdk` skill if it is installed.
Also read `node_modules/@ui-sdk/vue/docs/llms.txt`.

To build a new component, also search `node_modules/@ui-sdk/vue/docs/core.md` by heading.
Then read `node_modules/@ui-sdk/vue/docs/rendering.md`, which is in the same folder.

## Commits

A commit message is a Conventional Commits title only, for example `feat: add login form`.
Do not write a scope, a body or trailers.

On each commit, lint-staged fixes and checks the staged files.
It uses Oxlint, ESLint, markdownlint, ste-lint and Prettier, as `lint-staged.config.ts` shows.
Then Secretlint scans the staged files.
A commit fails if a tool cannot fix a problem automatically.

CI runs all checks again.
It also runs the checks that lint-staged does not run: the type check, the tests, archlint and Knip.

## Claude Code hooks

`.claude/settings.json` sets hooks for Claude Code.
After each edit, a hook runs `scripts/check-edited-file.ts` on the edited file.
The script runs Oxlint and ESLint on code and config files, and markdownlint and ste-lint on Markdown files.
If a check finds a problem, the hook sends the errors back to the agent.
Fix them before you continue.

The hook does not run the type check, the tests, archlint or Knip, because they examine the full project.
Run these checks before you commit.

At the start of a session, a hook runs `pnpm install` if `node_modules` does not exist.
The settings also let an agent run the `pnpm check:*`, build and test scripts without a permission prompt.

## Functional Core, Imperative Shell

Put pure logic in `src/core/`.
All other code in `src/` is the shell: components, stores, the router and `main.ts`.
The shell can import the core.
The core can import only other core files, with `./` or `@/core/` paths.

For urn-forge, the shell of each domain is the `shell` list of that domain in `urn-forge.config.ts`.
That list can include files in `src/core/` that use the core of the domain.
When a new file uses the core of a domain, add the file to the `shell` list of that domain.

Core code is synchronous and pure.
It cannot contain these items:

- Imports of Vue, Pinia, the router, ui-sdk or npm packages
- Browser globals or timer globals
- `Date.now()`, `new Date()` or `Math.random()`
- `let`, mutation, loops or classes
- `throw` or `try`
- Functions with no parameters, or functions that give no value

Use `map`, `filter` and `reduce` in the core, because loops are not permitted there.
Give time, random values and data to the core from the shell.
Do not put components in `src/core/`.
These style rules do not apply to tests in `src/core/`.

Core code must have 100% test coverage for lines, branches, functions and statements.
Run `pnpm test:coverage` to check the coverage.
CI also runs it.
The tool does not measure the shell.

## Third-party APIs

Each third-party HTTP API has an adapter in `src/adapters/<vendor>/`.
Only an adapter can use `fetch`, `XMLHttpRequest`, `WebSocket` or `EventSource`.
Only an adapter can import `valibot`.
ESLint finds these items in other files.

An adapter has these files:

- `client.ts` sends requests to the API and gives a `Result` from `src/core/result.ts`.
- `schema.ts` uses Valibot to check each response and changes it to a core type.
- `fake.ts` gives the same interface without a network, for tests.
- `__tests__/client.spec.ts` gives a fake `fetch` to the client and examines the results.

The app owns the interface that an adapter implements.
Put the interface and its `InjectionKey` in `src/ports/`.
`src/main.ts` makes the client and gives it to the app with the key.
Components and stores inject the port.
They do not import a client, and ESLint finds such an import.

The client catches each error and gives a failed `Result` with a message.
Thus the UI can show the message and a button that tries again.
Give a timeout to each request with `AbortSignal.timeout`.
Keep the domain types and the logic that uses them in `src/core/`.

In a component test, give the fake to `mountApp` as a plugin that gives the port to the app.
If `valibot` is not installed, run `pnpm add valibot`.

## Tests

A test must contain an assertion, and each `expect` must be in a test.
Oxlint finds a test without an assertion, a conditional `expect` and an `expect` without a matcher.
ESLint finds `if`, `switch` and the conditional operator in a test.
Write one test for each case.
Use `toStrictEqual`, not `toEqual`, because `toEqual` ignores `undefined` properties and class types.

`src/__tests__/setup.ts` turns on the ui-sdk strict mode, adds the jsdom stubs that ui-sdk needs and unmounts each component after its test.
A development warning from ui-sdk makes the test fail.
Only this file can assign to globals and contain empty functions.
The 60-line function limit does not apply to test files.
The unicorn rule `no-top-level-assignment-in-function` is off in test files.
An `expect` can have a message as its second argument, for example `expect(result.ok, result.error).toBe(true)`.

## TypeScript

Each tsconfig extends `tsconfig.strict.json`.
That file adds checks to `strict`, for example `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`.
It also adds `erasableSyntaxOnly`, which prevents enums and namespaces.
Change the strictness in `tsconfig.strict.json`, not in the other tsconfig files.

With `exactOptionalPropertyTypes`, you can omit an optional prop like `title?: string`.
But you cannot give it the value `undefined`.
If `undefined` is a correct value, declare the prop as `title?: string | undefined`.

The app and the tests use the ES2022 library, because the build supports browsers that do not have ES2023.
Thus some unicorn rules are off, because they ask for `toSorted`, `toReversed` or newer methods.
Copy an array before you sort or reverse it, for example `[...items].sort()`.

ESLint uses the `unopinionated` preset of `eslint-plugin-unicorn`, which does not enforce a personal style.
`eslint.config.ts` also turns on each rule of the `recommended` preset that unicorn marks as a problem.
Thus unicorn finds bugs, for example a mismatched `Map` key, but it does not ask you to rename variables.

`tsconfig.strict.json` also turns on `strictTemplates` for `vue-tsc`.
The type check fails on unknown components, props, events and directives in templates.
Templates can use `data-*` attributes on HTML elements, for example `data-testid`.

Do not use the non-null assertion `!`, because ESLint does not permit it.
If a value cannot be `undefined`, use `as` with the type, or check the value first.
A template string can contain numbers, but not booleans, arrays or values that can be `undefined`.

## Accessibility

ESLint examines Vue templates with the recommended rules of `eslint-plugin-vuejs-accessibility`.
For example, it finds images without `alt`, form controls without a label and click handlers on elements that a keyboard cannot use.
A label can contain its control, or it can refer to the `id` of the control with `for`.
The rules cannot find a `for` that refers to an `id` that does not exist.

The rules know the ui-sdk form controls, for example `Select`, `Checkbox` and `DatePicker`.
Put a ui-sdk control in a `Field` with a `FieldLabel`, or put it in a `<label>`.
Do not rename a ui-sdk import to get past an accessibility rule.
The rules do not examine `Toggle` and `FileInput`, because they render buttons.
A button gets its label from its text, or from `aria-label` if it has no text.

## Templates

Prettier adds spaces inside `{{ }}` in `v-pre` text, and this changes the text on the page.
Thus ESLint does not permit `{{` in an element with `v-pre`.
To show template syntax on the page, put the text in a script constant and render the constant.

## Architecture

`pnpm check:architecture` runs [archlint](https://github.com/archlinter/archlint) with `.archlint.yaml`.
CI fails if archlint finds one of these problems:

- Cycles
- Layer violations, because `src/core/` can import only `src/core/`
- Complexity of more than 15, or nesting of more than 4 levels
- Long parameter lists or large files
- God modules, barrel files, code clones or side-effect imports

archlint cannot read `.vue` files.
Thus it does not see imports that only components make.
For this reason, its dead-code detectors are off, and Knip finds dead code.

archlint does not read aliases from this tsconfig setup.
When you add a path alias to `tsconfig.app.json`, also add it to `aliases` in `.archlint.yaml`.

## Workflows

ESLint examines the GitHub Actions workflows in `.github/workflows/`.
It runs the official actionlint through `eslint-plugin-actionlint`.
The plugin downloads actionlint from GitHub Releases on the first run, and it verifies the checksum.
`eslint/workflows.ts` adds these security rules:

- Pin each `uses` to a full 40-character commit SHA.
- Do not put `${{ }}` expressions in `run` scripts, and give the value to the script with `env`.
- Set `persist-credentials: false` on each `actions/checkout` step.
- Declare top-level `permissions` in each workflow.
- Do not use the `pull_request_target` trigger.

CI also runs zizmor, which does more security audits than the local rules.
Comments are not permitted in YAML, thus a pinned SHA does not show its version.
To find the version, look up the SHA on GitHub.

## Dead code

`pnpm check:dead-code` runs [Knip](https://knip.dev).
CI fails if Knip finds an unused file, export, dependency or type.
Knip reads `.vue` files, thus it knows the code that only components use.
Delete dead code.
Do not tell Knip to ignore it.

## Markdown

Markdown is the only place for comments and explanations.
Write one sentence on each line, because this keeps the diffs small.
The `markdownlint-sentences-per-line` rule checks this, and lint-staged divides the lines for you on commit.

`pnpm check:markdown` runs markdownlint-cli2 with `.markdownlint-cli2.yaml`.
It uses the markdownlint style that agrees with Prettier.
CI fails if markdownlint finds a problem.
Inline `markdownlint-disable` comments have no effect.
markdownlint does not examine the vendored skill files in `.claude/skills/`.

## Prose

Write Markdown prose in ASD-STE100 Simplified Technical English (STE).
`pnpm check:prose` runs [ste-lint](https://github.com/mark1russell7/ste-lint) with `ste.config.json`.
CI and lint-staged fail on each error and each warning.

These are the most frequent rules:

- An instruction has a maximum of 20 words, and a description has a maximum of 25 words.
- A paragraph has a maximum of 6 sentences.
- Do not use semicolons, `-ing` verbs, Latin abbreviations or the modal verbs `should` and `may`.
- Write "for example", not "such as", and "do not", not "never".

The tool does not use the STE dictionary, because that dictionary is copyrighted.
Thus it does not find words that STE does not approve.
`ste.config.json` adds `run` as a technical verb, because it is a usual term in software.

## Dependencies

`pnpm check:audit` runs `scripts/audit.ts`.
The script finds each known vulnerability that has a fixed version.
It ignores a vulnerability without a fix, and it examines that vulnerability again on each run.
When a fix becomes available, the check fails until you update the dependency.

The check runs at these times:

- After each `pnpm install` or `pnpm add`, as a warning only
- On each commit that changes `package.json` or `pnpm-lock.yaml`, and it stops the commit
- In CI, and it stops the merge

`pnpm-workspace.yaml` sets `minimumReleaseAge` to 1440 minutes.
pnpm does not install a package version that is less than 24 hours old.
If this setting stops an install, stop and ask the user.
Do not add the package to `minimumReleaseAgeExclude`.

`pnpm-workspace.yaml` also sets `strictDepBuilds`.
An install fails if a dependency has an install script that nobody approved.
Examine the script before you approve it.

`pnpm check:dedupe` runs `pnpm dedupe --check`.
It fails if `pnpm dedupe` can remove a duplicate version from `pnpm-lock.yaml`.
It also fails if the lock file contains a version that is less than 24 hours old.
Run `pnpm dedupe` to correct the lock file.
CI runs this check, and lint-staged runs it when `package.json` or `pnpm-lock.yaml` changes.

`pnpm.overrides` in `package.json` forces fixed versions of seven transitive dependencies.
Remove an override when its parent package uses a fixed version.

Do not use `pnpm audit --ignore-unfixable`.
It writes `pnpm.auditConfig` to `package.json`, and that entry ignores the vulnerability permanently.
Also, its idea of "unfixable" is different, and it ignored a vulnerability with a fix in this project.

## The game

The design of the game is in `docs/game-design-document.pdf`.
`README.md` tells how the core, the shell and the contracts work together.

The core moves the game forward with `stepGame` from `src/core/game.ts`.
It gives the next state and the events of that step.
The shell plays sounds and draws frames from the state and the events.

`src/core/generator.ts` makes each cavern from a seed and a depth.
`src/core/maze.ts` plans the cells, the way to the exit, the branches and the loops of the maze.
`src/core/maze-level.ts` and `src/core/maze-parts.ts` put the chunks, landings, walls, doors and ladders in place, and `src/core/builders.ts` lists the chunk builders.
The chunks are in `src/core/chunks.ts`, `src/core/wall-chunks.ts`, `src/core/room-chunks.ts` and `src/core/shape-chunks.ts`, and `src/core/random.ts` gives the random numbers.
`src/core/shape-chunks.ts` also builds the three ways to the exit, and `src/core/themes.ts` dresses each chunk in the theme of its cavern.
`src/core/secrets.ts` runs hollow walls and echo stones, and `src/core/rooms.ts` runs echo halls and dark runs.

The random numbers come from a hash of the seed, thus the same seed always gives the same cavern.
Floor heights snap to a grid of 30 pixels, because the player cannot walk up a small step.
A test runs a bot through many generated caverns.
If you change a chunk, make sure that the bot can still finish each one.

## The contracts

Each rule of the game is in a contract.
A rule is anything that decides what happens, when, how much or how long.
This includes a rule that only changes how the game looks, for example how long a glow stays.

Put the rule in the contract first, then write the code.
Do not keep a rule only in the core or in the shell.
Do not put a number that decides play in the shell.

urn-forge checks the contracts.
Before you change a contract, follow the `urn-forge` skill in `.claude/skills/urn-forge/`.
For each fact of urn-forge, read `node_modules/urn-forge/AGENTS.md`.

`urn-forge.config.ts` lists the domains.
Each domain has a manifest, scenarios, a core, a shell and a generated harness.
The manifest of a domain is `contracts/<domain>/<domain>.manifest.yaml`, and its scenarios are in `contracts/<domain>/features/`.
The generated harness is `src/core/contracts/<domain>/<domain>.generated.ts`.

| Domain    | Manifest                                      | Core                    | What it decides                                                                                   |
| --------- | --------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------- |
| acoustics | `contracts/acoustics/acoustics.manifest.yaml` | `src/core/acoustics.ts` | Sounds, how far they carry, who heeds them, deaths, the exit and footing                          |
| movement  | `contracts/movement/movement.manifest.yaml`   | `src/core/movement.ts`  | Runs, jumps, flaps, wall kicks, clinging, falls, landings and collisions                          |
| creatures | `contracts/creatures/creatures.manifest.yaml` | `src/core/creatures.ts` | Hunters, eyes, nests and spiders, and what a touch or a pebble does to them                       |
| actions   | `contracts/actions/actions.manifest.yaml`     | `src/core/actions.ts`   | The voice, pebbles, the rest of the arm, chimes and how long things show                          |
| cavern    | `contracts/cavern/cavern.manifest.yaml`       | `src/core/cavern.ts`    | Chunks, the shape of a cavern, themes, exits, the key of each depth, secrets and crumbling ledges |
| echoes    | `contracts/echoes/echoes.manifest.yaml`       | `src/core/echoes.ts`    | Music, ink, dark runs, echo halls, danger, the exit glow, waves, the ridges and the threshold     |
| controls  | `contracts/controls/controls.manifest.yaml`   | `src/core/controls.ts`  | Touches, aims, keys, steering, the pace of a death, respawns and leaving the threshold            |
| party     | `contracts/party/party.manifest.yaml`         | `src/core/party.ts`     | Rooms, seats, colors, what the devices share and when, a lost partner and the end of a level      |

`src/core/together.ts` applies the poses, sounds, throws and snapshots of the partners to a game, through the party contract.
`src/core/fellows.ts` keeps the list of partners and their poses.
The PeerJS adapter in `src/adapters/peerjs/` sends the messages between the host and each guest.

Put a new rule in the domain that it is about.
Make a new domain only if no domain fits.

These parts stay outside the contracts, because they decide nothing in play:

- How a sprite, the ink or the fog is drawn.
- How a sound is made from its notes.
- The camera that follows the wanderer.
- Device events, haptics and the canvas size.

When you finish a change, tell which contract has each new rule.
If a rule stays outside a contract, tell why.

### Promises and tunings

Each number of a rule is a promise or a tuning.
A number is a promise when something outside its core depends on its exact value.
That can be another domain, the other device, the level design or the game design document.
A number in a `when` is also a promise, because it decides the output.
Any other number is a tuning, because only the feel of the game changes with it.

A `when` can read only the input.
To keep a tuning out of a `when`, give the tuning to the operation as a property of the input.
For example, the caller gives a hunter its stride, and the stride comes from `creatures.tunings.ts`.

Write a promise in the manifest as an exact number.
A change of a promise is a change of the contract, thus gate 5 asks a person for a new version.

Do not write a tuning in the manifest.
Write a property that stays true for each good value, for example `output.rise < 0.0` for a jump.
A scenario does not pin a tuning either.
Leave the column of a tuning out of the table, or write `Then the output is "<output>"` with no table.

A tuning becomes a promise when something outside its core starts to depend on its exact value.
For example, if a level needs a jump of exactly 3 tiles, the jump speed becomes a promise.
Then move the number into the manifest.

The code reads these numbers from two files in `src/core/`:

| File                   | What it holds                                                                   |
| ---------------------- | ------------------------------------------------------------------------------- |
| `<domain>.tunings.ts`  | Each tuning of the domain, for example the speed of a jump or the color of moss |
| `<domain>.promises.ts` | Each promise of the domain that the code reads, as a copy of the manifest       |

Each file exports one constant, `tunings` or `promises`.
Give each number a name that tells what it is, not the name of a rule.
A domain with no such number has no file, for example the creatures domain has no promises.

The harness checks each answer that uses a copy against the manifest.
To tune the game, change only `<domain>.tunings.ts`.
Each scenario must still pass, because no scenario depends on a tuning.
A core test can compare tunings of two domains, as `src/core/__tests__/shared-tunings.spec.ts` does.

### Use a contract

Do not edit a generated file.
Change the manifest, then run `pnpm contract:compile`.
The linters, Knip, archlint and the coverage do not examine the generated files.

Use a contract only through `runOperation`.
Do not use a function of a domain core directly.
In the core, give a failed result as a `violation` event.
In the shell, log a failed result as an error, and count it as a violation.

Gate 2 of `pnpm check:contract` examines the imports of each domain core and generated file.
It fails if a file imports one of them and is not in the `shell` list of that domain.
If the request does not name the new file, ask the user before you add it to a list.
Gate 2 does not read `.vue` files, thus a component gets a result of a domain through a `.ts` file.

ESLint stops an import in the shell of a module of `src/core/` that holds rules.
`eslint/shell.ts` lists the modules that the shell can import.
If ESLint stops an import, put the rule in a contract.
Do not add a module to the list to get past the error.

Run `pnpm check:contract` and `pnpm test:contract` before you commit.
CI runs both.
CI also runs `urn-forge verify --base` against the base commit of a pull request, or against the previous commit of a push to main.
It fails if a rule, an output or a scenario is removed or made weaker.
A weaker contract needs a new `version` in the manifest.
Only a person decides a new version, thus stop and ask.
