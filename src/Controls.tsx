import { Fragment, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import Icon from './Icon'
import type { Provider } from './profiles'
import { shortcut } from './shortcuts'

interface Props {
  provider?: Provider
  action?: ReactNode
  back?: () => void
  onKey: (command: NonNullable<ReturnType<typeof shortcut>>, event: KeyboardEvent) => void
  afterHelp?: () => void
  children: (help: () => void) => ReactNode
}

export default function Controls({ provider, action, back, onKey, children, afterHelp }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [full, setFull] = useState(!!globalThis.document?.fullscreenElement)
  const [enabled, setEnabled] = useState(!!globalThis.document?.fullscreenEnabled)
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  async function fullscreen() {
    if (!enabled) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setEnabled(false)
    }
  }
  const [helpOpen, setHelpOpen] = useState(false)
  const help = () => setHelpOpen(true)
  useEffect(() => {
    if (helpOpen) dialog.current?.showModal()
  }, [helpOpen])
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (dialog.current?.open || event.defaultPrevented) return
    const target = event.target
    const field = target instanceof HTMLInputElement ? target : null
    const command = shortcut(event, provider, !!field, !field?.value)
    if (!command) return
    if (command === 'launch' && target instanceof Element && target.closest('button:not(.choice)')) return
    if (
      event.ctrlKey &&
      event.key === 'c' &&
      (document.getSelection()?.toString() || field?.selectionStart !== field?.selectionEnd)
    )
      return
    event.preventDefault()
    if (event.repeat && command !== 'select') return
    if (command === 'fullscreen') void fullscreen()
    else if (command === 'help') help()
    else onKey(command, event)
  })
  useEffect(() => {
    function listener(event: KeyboardEvent) {
      handleKey(event)
    }
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])
  const rows = provider
    ? [
        ['Submit or resume', 'Enter'],
        ['Pause / resume', 'Ctrl .'],
        ['Interrupt / back', 'Esc'],
        ['Return to launcher', 'Ctrl B'],
      ]
    : [
        ['Select CLI', '↑ ↓'],
        ['Select by number', '1 – 4'],
        ['Open CLI', 'Enter'],
        ['Run demo', 'Space'],
      ]
  if (provider === 'claude' || provider === 'gemini') rows.push(['Cycle mode', 'Shift Tab'])
  if (provider === 'open') rows.push(['Cycle agent', 'Tab'], ['Show shortcuts', 'Ctrl P'])
  if (enabled) rows.push(['Toggle fullscreen', 'Ctrl Enter'])
  const fullLabel = full ? 'Exit fullscreen' : 'Fullscreen'
  return (
    <>
      <header>
        {back ? (
          <button id='backBtn' onClick={back}>
            <Icon name='back' />
            <span>Launcher</span>
          </button>
        ) : (
          <div id='shell'>
            <Icon name='terminal' />
            <span>
              guest<span className='dim'>@</span>busycode<span className='dim'>:~$</span>{' '}
              <span className='shellCommand'>busycode</span>
            </span>
          </div>
        )}
        <div className='actions'>
          {action}
          <button id='helpBtn' aria-label='Shortcuts' title='Shortcuts (?)' onClick={help}>
            <Icon name='keys' />
            <span>Shortcuts</span>
          </button>
          {enabled && (
            <button id='fullBtn' aria-label={fullLabel} title={fullLabel} onClick={fullscreen}>
              <Icon name={full ? 'shrink' : 'expand'} />
              <span>{fullLabel}</span>
            </button>
          )}
        </div>
      </header>
      {children(help)}
      <dialog
        aria-labelledby='helpTitle'
        ref={dialog}
        onClose={() => {
          setHelpOpen(false)
          afterHelp?.()
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !e.currentTarget.matches(':hover')) dialog.current?.close()
        }}
      >
        <div className='dialogHead'>
          <h2 id='helpTitle'>Shortcuts</h2>
          <button id='closeBtn' aria-label='Close' onClick={() => dialog.current?.close()}>
            <Icon name='close' />
          </button>
        </div>
        <dl>
          {rows.map(([label, key]) => (
            <Fragment key={label}>
              <dt>{label}</dt>
              <dd>
                <kbd>{key}</kbd>
              </dd>
            </Fragment>
          ))}
        </dl>
        <p>BusyCode simulates a coding agent. Nothing you type is sent or executed.</p>
      </dialog>
    </>
  )
}
