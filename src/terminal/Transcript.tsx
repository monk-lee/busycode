import { memo } from 'react'
import { taskLabel, type Flow } from '../simulation/flows'
import type { Provider } from '../profiles'
import type { Entry } from '../simulation/playback'
import type { Scenario } from '../simulation/scenarios'

const labels = {
  claude: ['Read', 'Update', 'Bash'],
  codex: ['Explored', 'Edited', 'Ran'],
  gemini: ['ReadFile', 'Edit', 'Shell'],
  open: ['Read', 'Edit', 'Run tests'],
}

function lineNumber(s: Scenario) {
  return Math.floor(s.lines * 0.625)
}

function Patch({ scenario: s }: { scenario: Scenario }) {
  const line = lineNumber(s)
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

function plan(provider: Provider, s: Scenario, flow: Flow) {
  const steps = flow.slice(flow.indexOf('plan') + 1)
  const title = { claude: 'Updated todos', codex: 'Updated Plan', gemini: 'Plan', open: 'Todos' }[provider]
  return (
    <div className='plan'>
      <b>{provider === 'gemini' ? '✦ ' : provider === 'open' ? '# ' : '• '}{title}</b>
      {steps.map((op, i) => (
        <div className='detail' key={op}>
          {provider === 'gemini' ? i + 1 + '. ' : '☐ '}{taskLabel(op, s)}
        </div>
      ))}
    </div>
  )
}

function lookup(provider: Provider, s: Scenario, kind: 'search' | 'explore') {
  const search = kind === 'search'
  const target = search ? s.before : './'
  const label = {
    claude: search ? 'Search' : 'Explore',
    codex: 'Explored',
    gemini: search ? 'SearchText' : 'ListDirectory',
    open: search ? 'Grep' : 'List',
  }[provider]
  const hit = s.path + ':' + lineNumber(s) + '  ' + s.before
  const details = search ? hit : 'README.md   ' + s.path + '   .gitignore'
  const prefix = { claude: '●', codex: '•', gemini: '✓', open: '→' }[provider]
  return (
    <div className='tool'>
      <span className='symbol'>{prefix}</span>
      <b>{label}</b>
      {provider === 'claude' ? '(' + target + ')' : provider !== 'codex' && ' ' + target}
      <div className='detail'>
        {provider === 'codex'
          ? '└ ' + (search ? 'Search ' + target + '\n  ' + hit : 'List files\n  ' + details)
          : (provider === 'claude' ? '⎿  ' : '') + details}
      </div>
    </div>
  )
}

function shell(provider: Provider, s: Scenario, kind: 'stat' | 'diff' | 'fail') {
  const line = lineNumber(s)
  const failed = kind === 'fail'
  const command = failed ? 'check ' + s.path : 'git diff ' + (kind === 'stat' ? '--stat ' : '') + '-- ' + s.path
  const label = { claude: 'Bash', codex: 'Ran', gemini: 'Shell', open: 'Bash' }[provider]
  const symbol = { claude: '●', codex: '•', gemini: failed ? '✗' : '✓', open: '#' }[provider]
  return (
    <div className='tool op2'>
      <span className='symbol'>{symbol}</span>
      <b>{label}</b>
      {provider === 'claude' ? '(' + command + ')' : ' ' + command}
      <div className='detail'>
        {provider === 'claude' ? '⎿  ' : provider === 'codex' ? '└ ' : ''}
        {failed ? (
          <>
            <span className='red'>FAIL {s.path}:{line}</span>
            {'\n  Expected  ' + s.after + '\n  Received  ' + s.before}
          </>
        ) : kind === 'stat' ? (
          <>
            {s.path + ' | 2 '}<span className='ok'>+</span><span className='red'>-</span>
            {'\n  1 file changed, 1 insertion(+), 1 deletion(-)'}
          </>
        ) : (
          <span className='muted'>{'@@ -' + line + ' +' + line + ' @@'}</span>
        )}
      </div>
      {kind === 'diff' && <Patch scenario={s} />}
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
  if (kind === 'plan') return plan(provider, s, entry.flow)
  if (kind === 'search' || kind === 'explore') return lookup(provider, s, kind)
  if (kind === 'stat' || kind === 'diff' || kind === 'fail') return shell(provider, s, kind)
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
      {kind === 'edit' && !entry.flow.includes('stat') && <Patch scenario={s} />}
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
