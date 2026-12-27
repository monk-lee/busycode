import { useEffect, useEffectEvent, useReducer } from 'react'
import { idle, playback } from './playback'

function draw() {
  return { random: Math.random(), jitter: Math.random() }
}

export function usePlayback(demo: string, now: number, mode: number) {
  const [state, dispatch] = useReducer(playback, { demo, now }, (initial) =>
    initial.demo ? playback(idle, { type: 'submit', task: initial.demo, now: initial.now, ...draw() }) : idle,
  )
  const advance = useEffectEvent(() =>
    dispatch({ type: 'tick', now: performance.now(), mode, ...draw() }),
  )
  useEffect(() => {
    if (state.status !== 'running') return
    let timer: number
    function schedule() {
      const delay = state.due - performance.now()
      if (delay <= 0) advance()
      else timer = window.setTimeout(schedule, Math.ceil(delay))
    }
    schedule()
    return () => window.clearTimeout(timer)
  }, [state.due, state.status])
  function submit(task: string) {
    dispatch({ type: 'submit', task, now: performance.now(), ...draw() })
  }
  function toggle() {
    dispatch({ type: 'toggle', now: performance.now() })
  }
  return { state, submit, toggle }
}
