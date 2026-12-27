import { memo } from 'react'
import type { Provider } from '../profiles'
import type { Entry } from '../simulation/playback'
import type { Scenario } from '../simulation/scenarios'

const labels = {
  claude: ['Read', 'Update', 'Bash'],
  codex: ['Explored', 'Edited', 'Ran'],
  gemini: ['ReadFile', 'Edit', 'Shell'],
  open: ['Read', 'Edit', 'Run tests'],
}
function Patch({ scenario: s }: { scenario: Scenario }) {
  const line = Math.floor(s.lines * 0.625)
  return (
    <div className='patch'>
      <div className='minus'>
        <span className='number'>{line}</span>
        <span className='sign'>-</span>
        {s.before}
      </div>
      <div className='plus'>
        <span className='number'>{line}</span>
        <span className='sign'>+</span>
        {s.after}
      </div>
    </div>
  )
}

function item(provider: Provider, entry: Entry) {
  if (entry.kind === 'request') return <div className='request'>{entry.text}</div>
  const { scenario: s, kind } = entry
  if (kind === 'next') return <div className='next'>{s.title}</div>
  if (kind === 'note')
    return (
      <div className='note'>
        {s.note}
        {provider === 'open' && (
          <div className='modelFoot'>
            ▣ {entry.mode ? 'Plan' : 'Build'} · Claude Sonnet · {entry.seconds}s
          </div>
        )}
      </div>
    )
  const index = { read: 0, edit: 1, test: 2 }[kind]
  const symbol = { claude: '●', codex: '•', gemini: '✓', open: kind === 'read' ? '→' : '#' }[provider]
  const label = labels[provider][index]
  const file = kind === 'test' ? s.command : s.path
  const output = { read: 'Read ' + s.lines + ' lines', edit: 'Added 1 line, removed 1 line', test: s.result }[
    kind
  ]
  let suffix, detail
  switch (provider) {
    case 'claude':
      suffix = '(' + file + ')'
      detail = '⎿  ' + output
      break
    case 'codex':
      if (kind !== 'read') suffix = ' ' + file
      if (kind === 'edit')
        suffix = (
          <>
            {suffix} (<span className='ok'>+1</span> <span className='red'>-1</span>)
          </>
        )
      else detail = '└ ' + (kind === 'read' ? 'Read ' + s.path : output)
      break
    case 'gemini':
      suffix = (
        <>
          {' '}
          {file}
          {kind === 'edit' && <span className='muted'> → Accepted (+1, -1)</span>}
        </>
      )
      if (kind !== 'edit') detail = output
      break
    case 'open':
      if (kind !== 'test') suffix = ' ' + s.path
      else detail = '$ ' + file + '\n' + output
  }
  return (
    <div className={'tool op' + index}>
      <div className='line'>
        <span className='symbol'>{symbol}</span>
        <b>{label}</b>
        {suffix}
      </div>
      {detail && <div className='detail'>{detail}</div>}
      {kind === 'edit' && <Patch scenario={s} />}
    </div>
  )
}

const Row = memo(function Row({ provider, entry }: { provider: Provider; entry: Entry }) {
  return item(provider, entry)
})

export default function Transcript({ provider, entries }: { provider: Provider; entries: Entry[] }) {
  return (
    <div role='log' aria-live='off' id='log'>
      {entries.map((entry) => (
        <Row key={entry.id} provider={provider} entry={entry} />
      ))}
    </div>
  )
}
