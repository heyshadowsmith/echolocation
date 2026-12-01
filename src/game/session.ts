import { createGame, stepGame } from '@/core/game'
import { firstStage, stages } from '@/core/stages'
import { tuning } from '@/core/tuning'
import { generateLevel } from '@/core/generator'
import { handOf } from '@/core/pebbles'
import type { Game, Level } from '@/core/types'
import { createSynth, type Synth } from './audio/synth'
import { cameraFor, screenToWorld, type Camera } from './camera'
import { createInput, type InputSource, type TouchState } from './input'
import { createAnim, stepAnim, type Anim } from './animator'
import { buzz } from './haptics'
import { render } from './renderer'

const dt = 1 / 60
const maxFrame = 0.25

type Mode = 'stages' | 'descent' | 'random'

export interface SessionView {
  mode: Mode
  stage: number
  depth: number
  seed: number
  name: string
  hint: string
  deaths: number
  status: Game['status'] | 'won'
  violations: number
}

export interface Session {
  touch: TouchState
  start: (stage: number) => void
  pause: () => void
  resume: () => void
  restart: () => void
  descend: (seed: number) => void
  explore: (seed: number, depth: number) => void
  dispose: () => void
}

interface State {
  mode: Mode
  stage: number
  depth: number
  seed: number
  game: Game
  running: boolean
  paused: boolean
  won: boolean
  violations: number
  camera: Camera
  anim: Anim
  lite: boolean
}

type Report = (view: SessionView) => void

const publish = (state: State, report: Report) => {
  report({
    mode: state.mode,
    stage: state.stage,
    depth: state.depth,
    seed: state.seed,
    name: state.game.level.name,
    hint: state.game.level.hint,
    deaths: state.game.deaths,
    status: state.won ? 'won' : state.game.status,
    violations: state.violations,
  })
}

const levelOf = (state: State): Level | undefined =>
  state.mode === 'stages' ? stages[state.stage] : generateLevel(state.seed, state.depth)

const load = (state: State, deaths: number) => {
  const level = levelOf(state)
  if (level === undefined) {
    state.won = true
    return
  }
  state.game = createGame(level, deaths)
}

const nextLevel = (state: State) => {
  if (state.mode === 'random') {
    state.won = true
    return
  }
  if (state.mode === 'descent') state.depth += 1
  else state.stage += 1
  load(state, state.game.deaths)
}

const advance = (state: State, input: InputSource, synth: Synth): boolean => {
  const controls = input.controls(
    (screen) => screenToWorld(state.camera, screen),
    handOf(state.game.player),
  )
  const before = state.game.status
  state.game = stepGame(state.game, controls, dt)
  synth.frame(state.game)
  buzz(state.game.events)
  stepAnim(state.anim, state.game, dt)
  const faults = state.game.events.filter((event) => event.kind === 'violation')
  for (const fault of faults) console.error(fault.message)
  state.violations += faults.length
  const { status, statusTime, deaths } = state.game
  if (status === 'dead' && statusTime > tuning.restartDelay) load(state, deaths + 1)
  if (status === 'escaped' && statusTime > tuning.restartDelay) nextLevel(state)
  return before !== state.game.status || faults.length > 0 || state.won
}

type Route = Pick<State, 'mode' | 'stage' | 'depth' | 'seed'>

const begin = (state: State, route: Route, report: Report) => {
  Object.assign(state, route, { running: true, paused: false, won: false })
  load(state, 0)
  publish(state, report)
}

const fitCanvas = (canvas: HTMLCanvasElement) => {
  const ratio = Math.min(2, devicePixelRatio || 1)
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
}

const listen = (canvas: HTMLCanvasElement, unlock: () => void): (() => void) => {
  const observer = new ResizeObserver(() => {
    fitCanvas(canvas)
  })
  fitCanvas(canvas)
  observer.observe(canvas)
  addEventListener('pointerdown', unlock)
  addEventListener('keydown', unlock)
  return () => {
    observer.disconnect()
    removeEventListener('pointerdown', unlock)
    removeEventListener('keydown', unlock)
  }
}

const initialState = (canvas: HTMLCanvasElement): State => {
  const game = createGame(firstStage, 0)
  return {
    mode: 'stages',
    stage: 0,
    depth: 1,
    seed: 0,
    game,
    running: false,
    paused: false,
    won: false,
    violations: 0,
    camera: cameraFor(game, canvas),
    anim: createAnim(),
    lite: matchMedia('(pointer: coarse)').matches,
  }
}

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
    const elapsed = clock.last === 0 ? 0 : (now - clock.last) / 1000
    clock.carry = Math.min(maxFrame, clock.carry + elapsed)
    clock.last = now
    for (; clock.carry >= dt && state.running && !state.paused && !state.won; clock.carry -= dt) {
      if (advance(state, input, synth)) publish(state, report)
    }
    state.camera = cameraFor(state.game, canvas, state.camera, elapsed)
    if (context !== null) render(context, state.game, state)
    clock.frame = requestAnimationFrame(tick)
  }

  clock.frame = requestAnimationFrame(tick)

  const launch = (route: Route) => {
    synth.resume()
    begin(state, route, report)
  }

  return {
    touch: input.touch,
    start: (index) => {
      launch({ mode: 'stages', stage: index, depth: 1, seed: 0 })
    },
    explore: (seed, depth) => {
      launch({ mode: 'random', stage: 0, depth, seed })
    },
    descend: (seed) => {
      launch({ mode: 'descent', stage: 0, depth: 1, seed })
    },
    pause: () => {
      state.paused = true
      synth.suspend()
    },
    resume: () => {
      state.paused = false
      synth.resume()
    },
    restart: () => {
      state.won = false
      load(state, state.game.deaths)
      publish(state, report)
    },
    dispose: () => {
      cancelAnimationFrame(clock.frame)
      unlisten()
      input.dispose()
    },
  }
}
