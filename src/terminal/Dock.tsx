import { useReducedMotion } from '../useReducedMotion'
import { useEffect, useState, type RefObject } from 'react'
import Icon from '../Icon'
import { type Profile, workspacePath } from '../profiles'
import { activeThought, type Playback, progressText } from '../simulation/playback'

function Progress({ profile, state }: { profile: Profile; state: Playback }) {
  const still = useReducedMotion()
  const [now, setNow] = useState(state.started)
  useEffect(() => {
    if (state.status !== 'running') return
    const ms = still || profile.id === 'codex' ? 1000 : 160
    const timer = setInterval(() => setNow(performance.now()), ms)
    return () => clearInterval(timer)
  }, [state.status, profile.id, still])
  const elapsed = Math.max(0, now - state.started)
  const frame = still ? 0 : Math.floor(elapsed / 160)
  const seconds = Math.floor(elapsed / 1000)
  const time = seconds < 60 ? seconds + 's' : Math.floor(seconds / 60) + 'm ' + (seconds % 60) + 's'
  if (state.status === 'idle') return profile.id === 'open' ? workspacePath : null
  if (state.status === 'paused') return 'Ⅱ Paused · Enter to resume'
  if (profile.id === 'open')
    return (
      <>
        <span className='meter'>{'▱'.repeat(frame % 5) + '▰' + '▱'.repeat(4 - (frame % 5))}</span>{' '}
        <span>esc</span> interrupt
      </>
    )
  if (profile.id === 'codex')
    return (
      <>
        • <b>{activeThought(state) ?? 'Working'}</b>{' '}
        <span className='muted'>
          ({time} • <strong>esc</strong> to interrupt)
        </span>
      </>
    )
  return (
    <>
      {profile.spin[frame % profile.spin.length]} {progressText(state)}…{' '}
      <span className='muted'>
        {profile.id === 'claude'
          ? '(' + time + ' · ↓ ' + state.tokens + ' tokens)'
          : '(esc to cancel, ' + time + ')'}
      </span>
    </>
  )
}

interface Props {
  profile: Profile
  state: Playback
  mode: number
  cycle: () => void
  help: () => void
  example: string
  prompt: RefObject<HTMLInputElement | null>
  value: string
  setValue: (input: string) => void
  submit: () => void
}
export default function Dock({
  profile,
  state,
  mode,
  cycle,
  help,
  example,
  prompt,
  submit,
  value,
  setValue,
}: Props) {
  const { id } = profile
  const idle = state.status === 'idle'
  const paused = state.status === 'paused'
  const placeholder = paused
    ? 'Press Enter to resume'
    : {
        claude: '',
        codex: 'Ask Codex to do anything',
        gemini: 'Type your message or @path/to/file',
        open: idle ? 'Ask anything… "' + example + '"' : 'Ask anything…',
      }[id]
  const modeButton = (
    <button className='cycle' onClick={cycle}>
      {profile.modes[mode]}
    </button>
  )
  const shortcuts = (
    <button className='hintBtn' onClick={help}>
      ? for shortcuts
    </button>
  )
  const progress = <Progress profile={profile} state={state} />
  return (
    <>
      <div id='indicator'>
        <div id='progress'>{id !== 'open' && progress}</div>
        <div id='hint'>{id === 'gemini' && shortcuts}</div>
      </div>
      <div id='modeLine'>
        {id === 'claude' && (
          <span>
            ◐ medium <span className='muted'>· /effort</span>
          </span>
        )}
        {id === 'gemini' && (
          <>
            {modeButton}
            <span>1 GEMINI.md file</span>
          </>
        )}
      </div>
      <div id='composer' data-placeholder={placeholder}>
        <label htmlFor='prompt' id='chevron'>
          {profile.prompt}
        </label>
        <input
          id='prompt'
          ref={prompt}
          autoFocus
          aria-label='Enter a simulated task'
          autoComplete='off'
          spellCheck={false}
          maxLength={500}
          enterKeyHint='send'
          placeholder={placeholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button id='send' aria-label='Send task' onClick={submit} disabled={!value.trim() && !paused}>
          <Icon name='enter' />
        </button>
      </div>
      {id === 'open' && (
        <div id='meta'>
          {modeButton} · <span>Claude Sonnet</span> <span className='provider'>OpenCode Zen</span> ·{' '}
          <span className='variant'>high</span>
        </div>
      )}
      <div id='status'>
        {id === 'claude' && (
          <>
            {modeButton}
            <span className='muted'> (shift+tab to cycle)</span>
          </>
        )}
        {id === 'codex' && (
          <>
            <div>GPT-5.6-Sol default · {workspacePath}</div>
            {shortcuts}
          </>
        )}
        {id === 'gemini' && (
          <>
            <div>
              workspace (/directory)
              <br />
              <span>{workspacePath}</span>
            </div>
            <div>
              sandbox
              <br />
              <span className='red'>no sandbox</span>
            </div>
            <div>
              /model
              <br />
              <span>Auto (Gemini 3)</span>
            </div>
            <div>
              context
              <br />
              <span>{Math.min(99, Math.ceil(state.tokens / 10000))}% used</span>
            </div>
          </>
        )}
        {id === 'open' && (
          <>
            <div id='location'>{progress}</div>
            <div className='openHints'>
              {idle ? (
                <button className='cycle' onClick={cycle}>
                  <span>tab</span> agents
                </button>
              ) : (
                <span id='counter'>
                  {state.tokens.toLocaleString('en-US')} ({Math.min(99, Math.round(state.tokens / 2000))}%)
                </span>
              )}
              <button className='hintBtn' onClick={help}>
                <span>ctrl+p</span> commands
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
