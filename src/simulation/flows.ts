import type { Provider } from '../profiles'
import type { Scenario } from './scenarios'

export type Operation = 'read' | 'search' | 'explore' | 'plan' | 'fail' | 'edit' | 'diff' | 'stat' | 'test'
export type Flow = readonly Operation[]

// Each CLI has a short review, a repair, and its own longer investigations.
const flows: Record<Provider, Flow[]> = {
  claude: [
    ['read', 'edit', 'test'],
    ['explore', 'search', 'read', 'edit', 'test', 'stat'],
    ['fail', 'read', 'edit', 'test'],
    ['diff', 'test'],
    ['search', 'plan', 'edit', 'stat', 'test'],
  ],
  codex: [
    ['plan', 'explore', 'edit', 'test'],
    ['fail', 'search', 'edit', 'stat', 'test'],
    ['explore', 'read', 'edit', 'test', 'stat'],
    ['stat', 'diff', 'test'],
    ['search', 'edit', 'test'],
  ],
  gemini: [
    ['search', 'read', 'edit', 'test'],
    ['read', 'plan', 'search', 'edit', 'test', 'stat'],
    ['diff', 'test', 'stat'],
    ['plan', 'explore', 'read', 'edit', 'test'],
    ['fail', 'search', 'read', 'edit', 'test'],
  ],
  open: [
    ['explore', 'read', 'edit', 'test'],
    ['plan', 'search', 'edit', 'test', 'stat'],
    ['stat', 'diff', 'test'],
    ['read', 'edit', 'stat', 'test'],
    ['fail', 'explore', 'edit', 'test'],
  ],
}

export function pickFlow(provider: Provider, unused: Flow[], previous: Flow, roll: number) {
  const pool = unused.length ? unused : flows[provider]
  const choices = pool.filter((flow) => flow !== previous)
  const flow = choices[Math.floor(roll * choices.length)]
  return { flow, unused: pool.filter((item) => item !== flow) }
}

export function taskLabel(op: Operation, s: Scenario) {
  switch (op) {
    case 'plan': return 'Plan changes'
    case 'explore': return 'Inspect workspace'
    case 'search': return 'Find matching lines'
    case 'read': return 'Read ' + s.path
    case 'fail': return 'Reproduce the issue'
    case 'edit': return 'Patch ' + s.path
    case 'diff': return 'Review pending diff'
    case 'stat': return 'Check diff stats'
    case 'test': return 'Run ' + s.command
  }
}
