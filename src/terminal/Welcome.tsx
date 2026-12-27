import { useReducedMotion } from '../useReducedMotion'
import { useEffect, useRef } from 'react'
import { workspacePath, type Provider } from '../profiles'
import { drawBlossom, drawOpen } from './marks'

function Blossom() {
  const still = useReducedMotion()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => drawBlossom(canvas.current!, still), [still])
  return <canvas ref={canvas} aria-hidden='true' id='blossom' width='456' height='456' />
}
function OpenMark() {
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => container.current!.querySelectorAll('canvas').forEach(drawOpen), [])
  return (
    <div className='openMark' role='img' aria-label='OpenCode' ref={container}>
      <canvas width='190' height='80' />
      <canvas width='190' height='80' />
    </div>
  )
}

export default function Welcome({ provider, task }: { provider: Provider; task: string }) {
  switch (provider) {
    case 'claude':
      return (
        <div className='ccHead'>
          <pre aria-hidden='true' className='clawd'>
            {' ▐▛███▛█ \n▝▜██████▀\n ▝▝   ▝▝ '}
          </pre>
          <div>
            <b>Claude Code</b> <span className='muted'>v2.1.358</span>
            <br />
            <span className='muted'>
              Opus 5.6 · API Usage Billing
              <br />
              {workspacePath}
            </span>
          </div>
        </div>
      )
    case 'codex':
      return (
        <>
          <div className='codexHead'>
            &gt;_ <b>OpenAI Codex</b> <span className='muted'>(v0.180.0)</span>
            <div className='muted'>{workspacePath}</div>
          </div>
          {!task && <Blossom />}
        </>
      )
    // Terminal icon adapted from Gemini CLI 0.74.1 (Google LLC, Apache-2.0).
    case 'gemini':
      return (
        <>
          <div className='gemHead'>
            <pre aria-hidden='true'>{'▝▜▄  \n  ▝▜▄\n ▗▟▀ \n▝▀   '}</pre>
            <div>
              <b>Gemini CLI</b> <span className='muted'>v0.74.1</span>
              <br />
              <br />
              <b>Signed in with Google:</b> guest@example.com <span className='muted'>/auth</span>
              <br />
              <b>Plan:</b> Google AI Pro <span className='muted'>/upgrade</span>
            </div>
          </div>
          <div className='tips'>
            Tips for getting started:
            <br />
            1. <span>/help</span> for more information
            <br />
            2. Ask coding questions, edit code or run commands
            <br />
            3. Be specific for the best results
          </div>
        </>
      )
    case 'open':
      return task || <OpenMark />
  }
}
