import { useRef, type CSSProperties } from 'react'
import Controls from '../Controls'
import Icon from '../Icon'
import { profiles, type Profile } from '../profiles'
import type { Scenario } from '../simulation/scenarios'
import Hero from './Hero'

const marks = {
  claude: Array.from({ length: 12 }, (_, i) => (
    <path
      key={i}
      transform={'rotate(' + i * 30 + ' 12 12)'}
      d={'M11 12 10 ' + (i % 3 === 1 ? 3 : 1) + 'h3l.3 11Z'}
    />
  )),
  codex: (
    <>
      <rect x='1.5' y='3' width='21' height='18' rx='5' fill='#e7ebf5' />
      <path d='m6 8 4 4-4 4m6 0h5' stroke='#18191c' strokeWidth='2' fill='none' />
    </>
  ),
  gemini: (
    <>
      <path fill='#91afff' d='M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0' />
      <path fill='#c394ff' d='M12 24Q11 13 0 12H24Q13 13 12 24' />
    </>
  ),
  open: (
    <>
      <path fill='#f3f3ee' fillRule='evenodd' d='M3 1H21V23H3ZM7 5V19H17V5Z' />
      <path fill='#888b90' d='M7 12H17V19H7Z' />
    </>
  ),
}
function Preview({ profile: p, example: s }: { profile: Profile; example: Scenario }) {
  const lead = {
    claude: 'Read(' + s.path + ')',
    codex: 'Explored workspace',
    gemini: 'ReadFile · ' + s.path,
    open: 'Read ' + s.path,
  }
  return (
    <div id='sample'>
      <div className='examplePrompt'>› {s.title}</div>
      <div>
        {p.bullet} {lead[p.id]}
      </div>
      <div className='sampleDetail'>└ Read {p.id === 'codex' ? s.path : s.lines + ' lines'}</div>
      <div className='thinking'>
        {p.spin[0]} {s.work}…
      </div>
    </div>
  )
}
interface Props {
  selected: number
  select: (index: number) => void
  launch: (index: number, demo: boolean) => void
  shuffle: () => void
  returning: boolean
  example: Scenario
}
export default function Launcher({ selected, select, launch, shuffle, returning, example }: Props) {
  const choices = useRef<HTMLDivElement>(null)
  const profile = profiles[selected]
  function move(key: string) {
    const count = profiles.length
    const next =
      key === 'ArrowDown'
        ? (selected + 1) % count
        : key === 'ArrowUp'
          ? (selected + count - 1) % count
          : Number(key) - 1
    select(next)
    choices.current?.querySelectorAll('button')[next].focus({ preventScroll: true })
  }
  return (
    <div id='app' style={{ '--accent': profile.accent } as CSSProperties}>
      <Controls
        onKey={(action, e) => {
          if (action === 'select') move(e.key)
          if (action === 'launch') launch(selected, e.key === ' ')
        }}
      >
        {() => (
          <>
            <main id='home'>
              <Hero />
              <div className='picker'>
                <section aria-label='CLI selection'>
                  <h2>Choose your CLI</h2>
                  <div id='choices' ref={choices}>
                    {profiles.map((p, i) => (
                      <button
                        key={p.id}
                        className='choice'
                        aria-pressed={selected === i}
                        autoFocus={returning && selected === i}
                        onClick={() => launch(i, false)}
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') select(i)
                        }}
                        onFocus={() => select(i)}
                      >
                        <span className='caret' aria-hidden='true'>
                          ›
                        </span>
                        <svg aria-hidden='true' viewBox='0 0 24 24' className='mark' fill={p.accent}>
                          {marks[p.id]}
                        </svg>
                        <span>{p.name}</span>
                        <kbd>{i + 1}</kbd>
                      </button>
                    ))}
                  </div>
                </section>
                <section id='preview' aria-label='CLI preview'>
                  <div className='previewBar'>
                    <span id='command'>{profile.cmd}</span>
                    <span className='live'>Preview</span>
                  </div>
                  <Preview profile={profile} example={example} />
                  <div className='demoBar'>
                    <button id='shuffleBtn' onClick={shuffle}>
                      <Icon name='shuffle' /> Shuffle
                    </button>
                    <button id='demoBtn' onClick={() => launch(selected, true)}>
                      <Icon name='play' /> Run demo
                    </button>
                  </div>
                </section>
              </div>
              <div className='legend'>
                <span>
                  <kbd>↑</kbd>
                  <kbd>↓</kbd> Select
                </span>
                <span>
                  <kbd>Enter</kbd> Launch
                </span>
                <span>
                  <kbd>Space</kbd> Demo
                </span>
              </div>
            </main>
            <footer id='footer'>
              <span>
                <i />
                Local simulation
              </span>
              <span>0 tokens spent</span>
            </footer>
          </>
        )}
      </Controls>
    </div>
  )
}
