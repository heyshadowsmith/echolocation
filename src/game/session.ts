import { createGame, stepGame } from '@/core/game'
import { firstStage, stages } from '@/core/stages'
import { tuning } from '@/core/tuning'
import { generateLevel } from '@/core/generator'
import { handOf } from '@/core/pebbles'
import type { Game, GameEvent, Level } from '@/core/types'
import { createSynth, type Synth } from './audio/synth'
import { cameraFor, screenToWorld, type Camera } from './camera'
import { createInput, type InputSource, type TouchState } from './input'
import { render } from './renderer'

const dt = 1 / 60
const maxFrame = 0.25

type Mode = 'stages' | 'descent'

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
  descend: (seed: number) => void
  dispose: () => void
}

interface State {
  mode: Mode
  stage: number
  depth: number
  seed: number
  game: Game
  running: boolean
  won: boolean
  violations: number
  camera: Camera
  landedAt: number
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
  state.mode === 'descent' ? generateLevel(state.seed, state.depth) : stages[state.stage]

const load = (state: State, deaths: number) => {
  const level = levelOf(state)
  if (level === undefined) {
    state.won = true
    return
  }
  state.game = createGame(level, deaths)
  state.landedAt = -1
}

const nextLevel = (state: State) => {
  if (state.mode === 'descent') state.depth += 1
  else state.stage += 1
  load(state, state.game.deaths)
}

const isLanding = (event: GameEvent) =>
  (event.kind === 'sound' || event.kind === 'silenced') && event.verb === 'landing'

const advance = (state: State, input: InputSource, synth: Synth): boolean => {
  const controls = input.controls(
    (screen) => screenToWorld(state.camera, screen),
    handOf(state.game.player),
  )
  const before = state.game.status
  state.game = stepGame(state.game, controls, dt)
  synth.frame(state.game)
  if (state.game.events.some(isLanding)) state.landedAt = state.game.time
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
  Object.assign(state, route, { running: true, won: false })
  load(state, 0)
  publish(state, report)
}

const fitCanvas = (canvas: HTMLCanvasElement) => {
  const ratio = Math.min(2, devicePixelRatio || 1)
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
}

export const createSession = (canvas: HTMLCanvasElement, report: Report): Session => {
  const context = canvas.getContext('2d')
  const synth = createSynth()
  const input = createInput(canvas)
  const game = createGame(firstStage, 0)
  const state: State = {
    mode: 'stages',
    stage: 0,
    depth: 1,
    seed: 0,
    game,
    running: false,
    won: false,
    violations: 0,
    camera: cameraFor(game, canvas.width, canvas.height),
    landedAt: -1,
  }
  const clock = { frame: 0, last: 0, carry: 0 }
  const resize = () => {
    fitCanvas(canvas)
  }
  const unlock = () => {
    if (state.running) synth.resume()
  }

  const tick = (now: number) => {
    const elapsed = clock.last === 0 ? 0 : (now - clock.last) / 1000
    clock.carry = Math.min(maxFrame, clock.carry + elapsed)
    clock.last = now
    for (; clock.carry >= dt && state.running && !state.won; clock.carry -= dt) {
      if (advance(state, input, synth)) publish(state, report)
    }
    state.camera = cameraFor(state.game, canvas.width, canvas.height)
    if (context !== null) render(context, state.game, state.camera, state.landedAt)
    clock.frame = requestAnimationFrame(tick)
  }

  fitCanvas(canvas)
  addEventListener('resize', resize)
  addEventListener('pointerdown', unlock)
  addEventListener('keydown', unlock)
  clock.frame = requestAnimationFrame(tick)

  return {
    touch: input.touch,
    start: (index) => {
      synth.resume()
      begin(state, { mode: 'stages', stage: index, depth: 1, seed: 0 }, report)
    },
    descend: (seed) => {
      synth.resume()
      begin(state, { mode: 'descent', stage: 0, depth: 1, seed }, report)
    },
    dispose: () => {
      cancelAnimationFrame(clock.frame)
      removeEventListener('resize', resize)
      removeEventListener('pointerdown', unlock)
      removeEventListener('keydown', unlock)
      input.dispose()
    },
  }
}
