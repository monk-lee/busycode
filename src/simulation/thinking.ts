import type { Flow } from './flows'

const variants = [
  'Overthinking',
  'Questioning previous decisions',
  'Reconsidering everything',
  'Consulting the rubber duck',
  'Reading between the lines',
  'Thinking twice',
  'Counting edge cases',
  'Checking the fine print',
  'Looking for a simpler way',
  'Negotiating with reality',
  'Retracing my steps',
  'Asking the other brain cell',
]

// One draw per task. Split the 20% interval evenly among available moments.
export function thinkingStep(flow: Flow, roll: number) {
  const chance = 0.2
  if (roll >= chance) return null
  const slots = [0]
  const edit = flow.indexOf('edit')
  if (edit > 0) slots.push(edit)
  const failed = flow.indexOf('fail')
  if (failed >= 0 && failed + 1 !== edit) slots.push(failed + 1)
  return slots[Math.floor((roll / chance) * slots.length)]
}

export function thinkingLabel(previous: string | null, roll: number) {
  // Keep the original catchphrase in rotation as the list grows.
  const original = 'Ultra Thinking'
  const weight = previous === original ? 0 : 0.25
  if (roll < weight) return original
  const choices = variants.filter((label) => label !== previous)
  return choices[Math.floor(((roll - weight) / (1 - weight)) * choices.length)]
}
