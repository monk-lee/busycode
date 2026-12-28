import type { Provider } from '../profiles'
import { pickFlow, type Flow, type Operation } from './flows.ts'
import { scenarios, type Scenario } from './scenarios.ts'
import { thinkingLabel, thinkingStep } from './thinking.ts'

export const historyLimit = 80
type Phase = Operation | 'note' | 'next'

function currentPhase({ flow, step }: Playback): Phase {
  return flow[step] ?? (step === flow.length ? 'note' : 'next')
}

// Pick a fresh pace for each file, then vary each operation independently.
function delayAfter(phase: Phase, pace: number, jitter: number) {
  switch (phase) {
    case 'explore':
    case 'diff':
    case 'plan':
    case 'fail':
    case 'read':
      return Math.round((550 + jitter * 550) * pace)
    case 'edit':
      return Math.round((900 + jitter * 600) * pace)
    case 'search':
    case 'stat':
      return Math.round((300 + jitter * 450) * pace)
    case 'test':
      return Math.round((500 + jitter * 700) * pace)
    case 'note':
      // Leave time to read the punchline even during a fast run.
      return 1200 + Math.round(jitter * 800)
    case 'next':
      return 180 + Math.round(jitter * 500)
  }
}
export type Entry = { id: number } & (
  | { kind: 'request'; text: string }
  | { kind: Phase; scenario: Scenario; flow: Flow; seconds: number; mode: number }
)

export interface Playback {
  status: 'idle' | 'running' | 'paused'
  task: string
  scenario: Scenario
  remaining: Scenario[]
  provider: Provider
  flow: Flow
  unused: Flow[]
  step: number
  thinkAt: number | null
  lastThought: string | null
  pace: number
  due: number
  started: number
  pausedAt: number
  tokens: number
  files: string[]
  entries: Entry[]
}

export const idle: Playback = {
  status: 'idle',
  task: '',
  scenario: scenarios[0],
  remaining: scenarios,
  provider: 'claude',
  flow: [],
  unused: [],
  step: 0,
  thinkAt: null,
  lastThought: null,
  pace: 1,
  due: 0,
  started: 0,
  pausedAt: 0,
  tokens: 0,
  files: [],
  entries: [],
}

type Draw = { random: number; jitter: number; roll: number; thinkRoll: number; labelRoll: number }

type Action =
  | { type: 'toggle'; now: number }
  | ({ type: 'submit'; provider: Provider; task: string; now: number } & Draw)
  | ({ type: 'tick'; now: number; mode: number } & Draw)

export function activeThought(state: Playback) {
  return state.status === 'running' && state.thinkAt === state.step ? state.lastThought : null
}

// Thinking replaces the normal wait before an operation. The operation stays pending.
function schedule(
  state: Playback,
  { step, flow }: Pick<Playback, 'step' | 'flow'>,
  action: Draw & { now: number },
  delay: number,
) {
  const thinkAt = step === 0 ? thinkingStep(flow, action.thinkRoll) : state.thinkAt
  const thinking = step === thinkAt
  return {
    thinkAt,
    lastThought: thinking ? thinkingLabel(state.lastThought, action.labelRoll) : state.lastThought,
    due: action.now + (thinking ? 1000 + Math.round(action.jitter * 2000) : delay),
  }
}

function pick(state: Playback, random: number, title?: string) {
  const pool = state.remaining.length ? state.remaining : scenarios
  const candidates = pool.length > 1 && state.task ? pool.filter((s) => s !== state.scenario) : pool
  const scenario =
    (title && scenarios.find((s) => s.title === title)) || candidates[Math.floor(random * candidates.length)]
  return { scenario, remaining: pool.filter((s) => s !== scenario) }
}

function toggle(state: Playback, now: number): Playback {
  if (state.status === 'idle') return state
  if (state.status === 'running') return { ...state, status: 'paused', pausedAt: now }
  const gap = now - state.pausedAt
  return { ...state, status: 'running', started: state.started + gap, due: state.due + gap, pausedAt: 0 }
}

export function playback(state: Playback, action: Action): Playback {
  const { now } = action
  if (action.type === 'toggle') return toggle(state, now)
  const id = (state.entries.at(-1)?.id ?? 0) + 1
  const history = state.entries.slice(1 - historyLimit)
  if (action.type === 'submit') {
    const task = action.task.trim()
    if (!task) return state.status === 'paused' ? toggle(state, now) : state
    const next = { ...pickFlow(action.provider, state.unused, state.flow, action.roll), step: 0 }
    return {
      ...idle,
      ...pick(state, action.random, task),
      ...next,
      ...schedule(state, next, action, 120 + Math.round(action.jitter * 260)),
      provider: action.provider,
      status: 'running',
      task,
      started: now,
      entries: [...history, { kind: 'request', id, text: task }],
    }
  }
  if (state.status !== 'running' || now < state.due) return state
  const phase = currentPhase(state)
  const next = phase === 'next'
    ? {
        ...pick(state, action.random),
        ...pickFlow(state.provider, state.unused, state.flow, action.roll),
        step: 0,
      }
    : { scenario: state.scenario, flow: state.flow, step: state.step + 1 }
  const { scenario, flow } = next
  const pace = state.step === 0 ? 0.5 + action.random : state.pace
  const entry: Entry = {
    kind: phase,
    id,
    scenario,
    flow,
    seconds: Math.floor((now - state.started) / 1000),
    mode: action.mode,
  }
  return {
    ...state,
    ...next,
    pace,
    ...schedule(state, next, action, delayAfter(phase, pace, action.jitter)),
    files:
      phase === 'edit' && !state.files.includes(scenario.path)
        ? [...state.files, scenario.path]
        : state.files,
    tokens: state.tokens + 120 + state.step * 46,
    entries: [...history, entry],
  }
}

export function progressText(state: Playback) {
  const thought = activeThought(state)
  if (thought) return thought
  const { scenario } = state
  switch (currentPhase(state)) {
    case 'plan':
      return 'Planning changes'
    case 'search':
      return 'Searching for matches'
    case 'fail':
      return 'Reproducing the issue'
    case 'stat':
    case 'diff':
      return 'Reviewing the diff'
    case 'explore':
    case 'read':
      return 'Exploring workspace'
    case 'edit':
      return scenario.work
    case 'test':
      return 'Verifying changes'
    case 'note':
      return 'Reviewing the evidence'
    case 'next':
      return 'Planning next steps'
  }
}
