import { createGame, stepGame } from '@/core/game'
import { generateLevel } from '@/core/generator'
import { handOf } from '@/core/pebbles'
import type { Game, LevelStart, Partner, PartnerPose, Point } from '@/core/types'
import { createSynth, type Synth } from './audio/synth'
import { cameraFor, screenToWorld, type Camera } from './camera'
import { controls as rules } from '@/core/controls'
import { runOperation } from '@/core/contracts/controls/controls.generated'
import { createInput, type InputSource, type TouchState } from './input'
import { createAnim, ownEvents, partnerEvents, stepAnim, type Anim } from './animator'
import { buzz } from './haptics'
import { createEffects, stepEffects, type Effects } from './effects'
import type { Controls } from '@/core/types'
import { drawStage, listen, resting } from './stage'
import { spawnOf, type Party } from './party'
import { followLevel, partnersShown } from '@/core/together'
import type { SessionView } from './session-view'

const dt = 1 / 60
const backdropSeed = 1
const maxFrame = 0.25

type Mode = SessionView['mode']

export type { SessionView } from './session-view'

export interface Session {
  touch: TouchState
  pause: () => void
  resume: () => void
  restart: () => void
  proceed: () => void
  descend: (seed: number, depth: number) => void
  explore: (seed: number, depth: number) => void
  together: (party: Party, start: LevelStart, host?: PartnerPose) => void
  follow: (depth: number, won: boolean) => void
  leave: () => void
  dispose: () => void
}

interface State {
  mode: Mode
  depth: number
  seed: number
  game: Game
  running: boolean
  paused: boolean
  won: boolean
  violations: number
  camera: Camera
  anim: Anim
  partnerAnims: Map<number, Anim>
  fx: Effects
  lite: boolean
  released: boolean
  tapped: boolean
  party: Party | undefined
}

type Report = (view: SessionView) => void

const publish = (state: State, report: Report) => {
  report({
    mode: state.mode,
    depth: state.depth,
    seed: state.seed,
    name: state.game.level.name,
    deaths: state.game.deaths,
    status: state.won ? 'won' : state.game.status,
    violations: state.violations,
    stones: {
      found: state.game.stones.filter((stone) => stone.found).length,
      total: state.game.stones.length,
    },
    flares: state.game.flares.filter((flare) => flare.taken).length,
  })
}

type Placed = Pick<Partner, 'pose' | 'present'>

const load = (state: State, deaths: number, partners: readonly Placed[] = [], own?: Point) => {
  const level = generateLevel(state.seed, state.depth)
  const spot = spawnOf(state.party, level, partners, own)
  for (const fault of spot.faults) console.error(fault)
  state.violations += spot.faults.length
  const game = createGame(level, deaths, spot.value)
  state.game = state.party === undefined ? game : state.party.join(game, state.game)
  state.anim = createAnim()
  state.partnerAnims = new Map()
  state.fx = createEffects()
  state.released = false
  state.tapped = false
}

const momentOf = (game: Game) => ({
  status: game.status,
  status_time: game.statusTime,
})

const pace = (game: Game): number => {
  const result = runOperation(rules, 'pace_time', momentOf(game))
  return result.ok ? result.value.pace : 1
}

const comesBack = (game: Game): boolean => {
  const result = runOperation(rules, 'return_from_death', momentOf(game))
  return result.ok && result.output === 'respawn'
}

const leaves = (state: State, controls: Controls): boolean => {
  const pressed =
    state.tapped ||
    controls.jump ||
    controls.pulse ||
    controls.pebble ||
    controls.left ||
    controls.right
  const result = runOperation(rules, 'leave_threshold', {
    lingered: state.game.statusTime,
    released: state.released || state.tapped,
    pressed,
  })
  state.tapped = false
  if (!result.ok) {
    console.error(
      `leave_threshold: ${result.failures.map((failure) => failure.failure_message).join(', ')}`,
    )
    state.violations += 1
    return false
  }
  state.released = result.value.released
  return result.output === 'leave'
}

const nextLevel = (state: State) => {
  state.party?.advance(state.depth + 1, state.mode === 'random')
  if (state.mode === 'random') {
    state.won = true
    return
  }
  state.depth += 1
  load(state, state.game.deaths)
}

const advance = (state: State, input: InputSource, synth: Synth): boolean => {
  const controls = state.paused
    ? resting
    : input.controls((screen) => screenToWorld(state.camera, screen), handOf(state.game.player))
  const before = state.game.status
  const stepped = stepGame(state.game, controls, dt)
  state.game = state.party === undefined ? stepped : state.party.exchange(stepped, dt)
  stepPartner(state)
  synth.frame(state.game)
  buzz(state.game.events)
  stepAnim(state.anim, { ...state.game, events: ownEvents(state.game.events) }, dt)
  stepEffects(state.fx, state.game, dt)
  const faults = state.game.events.filter((event) => event.kind === 'violation')
  for (const fault of faults) console.error(fault.message)
  state.violations += faults.length
  const { status, deaths } = state.game
  if (comesBack(state.game)) load(state, deaths + 1, state.game.party?.partners, state.game.footing)
  if (status === 'escaped' && leaves(state, controls)) {
    nextLevel(state)
    if (!state.won) synth.arrive()
  }
  const found = state.game.events.some((event) => event.kind === 'found' || event.kind === 'flare')
  return before !== state.game.status || faults.length > 0 || state.won || found
}

const stepPartner = (state: State) => {
  for (const partner of partnersShown(state.game)) {
    const anim = state.partnerAnims.get(partner.seat) ?? createAnim()
    state.partnerAnims.set(partner.seat, anim)
    const events = partnerEvents(state.game.events, partner.seat)
    stepAnim(anim, { ...state.game, player: partner.body, events }, dt)
  }
}

const playing = (state: State): boolean =>
  state.running && !state.won && (!state.paused || state.party !== undefined)

type Route = Pick<State, 'mode' | 'depth' | 'seed'>

const begin = (state: State, route: Route, report: Report, host?: PartnerPose) => {
  Object.assign(state, route, { running: true, paused: false, won: false })
  load(state, 0, host === undefined ? [] : [{ pose: host, present: true }])
  publish(state, report)
}

const idleBackdrop = (state: State) => {
  if (state.game.status !== 'playing') load(state, 0)
  const pulse = state.game.time % 2.6 < 0.05
  state.game = stepGame(state.game, { ...resting, pulse }, dt)
  stepEffects(state.fx, state.game, dt)
}

const fault = (state: State) => (message: string) => {
  console.error(message)
  state.violations += 1
}

const initialState = (canvas: HTMLCanvasElement): State => {
  const game = createGame(generateLevel(backdropSeed, 1), 0)
  return {
    mode: 'descent',
    depth: 1,
    seed: backdropSeed,
    game,
    running: false,
    paused: false,
    won: false,
    violations: 0,
    camera: cameraFor(game, canvas),
    anim: createAnim(),
    partnerAnims: new Map(),
    fx: createEffects(),
    lite: matchMedia('(pointer: coarse)').matches,
    released: false,
    tapped: false,
    party: undefined,
  }
}

const partyControls = (
  state: State,
  launch: (route: Route, party: Party | undefined, host?: PartnerPose) => void,
  arrived: () => void,
): Pick<Session, 'together' | 'follow' | 'leave'> => ({
  together: (party, start, host) => {
    launch(start, party, host)
  },
  follow: (depth, won) => {
    const next = followLevel(state.depth, depth, won)
    for (const message of next.faults) fault(state)(message)
    state.won = state.won || next.value.won
    if (next.value.depth !== state.depth) {
      state.depth = next.value.depth
      load(state, state.game.deaths)
    }
    arrived()
  },
  leave: () => {
    state.party?.close()
    state.party = undefined
  },
})

const menuControls = (
  state: State,
  synth: Synth,
  changed: () => void,
): Pick<Session, 'pause' | 'resume' | 'proceed' | 'restart'> => ({
  pause: () => {
    state.paused = true
    synth.suspend()
  },
  resume: () => {
    state.paused = false
    synth.resume()
  },
  proceed: () => {
    state.tapped = true
  },
  restart: () => {
    state.won = false
    load(state, state.game.deaths)
    changed()
  },
})

export const createSession = (canvas: HTMLCanvasElement, report: Report): Session => {
  const context = canvas.getContext('2d')
  const synth = createSynth()
  const input = createInput(canvas)
  const state = initialState(canvas)
  const clock = { frame: 0, last: 0, carry: 0 }
  const unlisten = listen(canvas, () => {
    if (state.running) synth.resume()
  })

  const tick = (now: number) => {
    clock.frame = requestAnimationFrame(tick)
    const elapsed = clock.last === 0 ? 0 : (now - clock.last) / 1000
    clock.carry = Math.min(maxFrame, clock.carry + elapsed * pace(state.game))
    clock.last = now
    for (; clock.carry >= dt && playing(state); clock.carry -= dt) {
      if (advance(state, input, synth)) publish(state, report)
    }
    if (!state.running) idleBackdrop(state)
    state.camera = cameraFor(state.game, canvas, state.camera, elapsed)
    if (context !== null) drawStage(context, state, fault(state))
  }

  clock.frame = requestAnimationFrame(tick)

  const launch = (route: Route, party: Party | undefined, host?: PartnerPose) => {
    synth.resume()
    if (state.party !== party) state.party?.close()
    state.party = party
    begin(state, route, report, host)
    synth.arrive()
  }

  return {
    touch: input.touch,
    explore: (seed, depth) => {
      launch({ mode: 'random', depth, seed }, undefined)
    },
    descend: (seed, depth) => {
      launch({ mode: 'descent', depth, seed }, undefined)
    },
    ...partyControls(state, launch, () => {
      synth.arrive()
      publish(state, report)
    }),
    ...menuControls(state, synth, () => {
      publish(state, report)
    }),
    dispose: () => {
      state.party?.close()
      cancelAnimationFrame(clock.frame)
      unlisten()
      input.dispose()
    },
  }
}
