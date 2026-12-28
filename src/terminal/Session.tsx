import { useLayoutEffect, useRef, useState } from 'react'
import Controls from '../Controls'
import Icon from '../Icon'
import type { Profile } from '../profiles'
import { activeThought } from '../simulation/playback'
import type { Scenario } from '../simulation/scenarios'
import { usePlayback } from '../simulation/usePlayback'
import Welcome from './Welcome'
import Transcript from './Transcript'
import Dock from './Dock'
import OpenSidebar from './OpenSidebar'
import './terminal.css'

interface Props {
  profile: Profile
  example: Scenario
  demo: string
  now: number
  back: () => void
}

export default function Session({ profile, example, demo, now, back }: Props) {
  const [mode, setMode] = useState(0)
  const [menu, setMenu] = useState(false)
  const [value, setValue] = useState('')
  const [follow, setFollow] = useState(true)
  const view = useRef<HTMLDivElement>(null)
  const prompt = useRef<HTMLInputElement>(null)
  const { state, submit, toggle } = usePlayback(profile.id, demo, now, mode)
  const idle = state.status === 'idle'
  const running = state.status === 'running'
  const thought = activeThought(state)
  const classes = [
    'inSession',
    idle && 'idle',
    menu && 'menuOpen',
    profile.id === 'open' && mode === 1 && 'plan',
  ]
    .filter(Boolean)
    .join(' ')

  useLayoutEffect(() => {
    const history = view.current!
    if (follow) history.scrollTop = history.scrollHeight
  }, [state.entries, follow, thought])
  function focus() {
    setMenu(false)
    prompt.current?.focus({ preventScroll: true })
  }
  function cycle() {
    setMode((m) => (m + 1) % profile.modes.length)
    focus()
  }
  function send(task = value) {
    if (task.trim() || state.status === 'paused') {
      submit(task)
      setValue('')
      setFollow(true)
    }
    focus()
  }
  function pause() {
    toggle()
    focus()
  }
  const action = idle ? (
    <button id='playBtn' onClick={() => send(example.title)}>
      <Icon name='play' />
      Run demo
    </button>
  ) : (
    <button id='pauseBtn' onClick={pause}>
      <Icon name={running ? 'pause' : 'play'} />
      <span>{running ? 'Pause' : 'Resume'}</span>
    </button>
  )
  return (
    <div id='app' data-mode={profile.id} className={classes}>
      <Controls
        provider={profile.id}
        action={action}
        back={back}
        afterHelp={focus}
        onKey={(command) => {
          switch (command) {
            case 'interrupt':
              if (menu) focus()
              else if (running) pause()
              else back()
              break
            case 'back':
              back()
              break
            case 'pause':
              pause()
              break
            case 'cycle':
              cycle()
              break
            case 'submit':
              send()
              break
          }
        }}
      >
        {(help) => (
          <>
            <button
              id='menu'
              title='BusyCode controls'
              aria-label='BusyCode controls'
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              •••
            </button>
            <main id='session' aria-label={profile.name + ' simulator'} onPointerDown={() => setMenu(false)}>
              <div className='terminal'>
                <div
                  id='view'
                  ref={view}
                  tabIndex={0}
                  aria-label='Session history'
                  onScroll={(e) => {
                    const v = e.currentTarget
                    setFollow(v.scrollHeight - v.clientHeight - v.scrollTop < 34)
                  }}
                  onClick={() => {
                    if (!document.getSelection()?.toString()) focus()
                  }}
                >
                  <div className='flow'>
                    <div id='welcome'>
                      <Welcome provider={profile.id} task={state.task} />
                    </div>
                    <Transcript provider={profile.id} entries={state.entries} />
                    {profile.id === 'open' && thought && (
                      <div className='thought'>
                        <div>{thought}</div>
                        <div className='muted'>{state.scenario.work}…</div>
                      </div>
                    )}
                  </div>
                </div>
                <div id='dock'>
                  {!follow && (
                    <button
                      id='latest'
                      onClick={() => {
                        setFollow(true)
                        focus()
                      }}
                    >
                      ↓ Latest
                    </button>
                  )}
                  <Dock
                    {...{ profile, state, mode, cycle, help, prompt, value, setValue }}
                    example={example.title}
                    submit={() => send()}
                  />
                </div>
              </div>
              {profile.id === 'open' &&
                (idle ? <div id='release'>2.6.7</div> : <OpenSidebar state={state} />)}
            </main>
          </>
        )}
      </Controls>
    </div>
  )
}
