import { scenarios, type Scenario } from './scenarios.ts'

export const historyLimit = 80
const phases = ['read', 'edit', 'test', 'note', 'next'] as const
type Phase = (typeof phases)[number]
const delays = { read: 4300, edit: 2900, test: 2500, note: 4200, next: 1700 }
export type Entry = { id: number } & (
  { kind: 'request'; text: string } | { kind: Phase; scenario: Scenario; seconds: number; mode: number }
)

export interface Playback {
  status: 'idle' | 'running' | 'paused'
  task: string
  scenario: Scenario
  remaining: Scenario[]
  phase: Phase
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
  phase: 'read',
  due: 0,
  started: 0,
  pausedAt: 0,
  tokens: 0,
  files: [],
  entries: [],
}

type Action =
  | { type: 'toggle'; now: number }
  | { type: 'submit'; task: string; now: number; random: number }
  | { type: 'tick'; now: number; random: number; mode: number }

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
    return {
      ...idle,
      ...pick(state, action.random, task),
      status: 'running',
      task,
      started: now,
      due: now + 450,
      entries: [...history, { kind: 'request', id, text: task }],
    }
  }
  if (state.status !== 'running' || now < state.due) return state
  const { phase } = state
  const selection =
    phase === 'next' ? pick(state, action.random) : { scenario: state.scenario, remaining: state.remaining }
  const { scenario } = selection
  const index = phases.indexOf(phase)
  const entry: Entry = {
    kind: phase,
    id,
    scenario,
    seconds: Math.floor((now - state.started) / 1000),
    mode: action.mode,
  }
  return {
    ...state,
    ...selection,
    phase: phases[(index + 1) % phases.length],
    due: now + delays[phase],
    files:
      phase === 'edit' && !state.files.includes(scenario.path)
        ? [...state.files, scenario.path]
        : state.files,
    tokens: state.tokens + 120 + index * 46,
    entries: [...history, entry],
  }
}

export function progressText({ phase, scenario }: Playback) {
  switch (phase) {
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
