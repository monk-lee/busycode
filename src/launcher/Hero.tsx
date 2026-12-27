import { useReducedMotion } from '../useReducedMotion'
import { useEffect, useRef, useState } from 'react'
import { drawWord, drawCat } from './pixels'

const jokes = [
  'The intern is on break.',
  'git commit -m "meow"',
  'Purr request approved.',
  'Still compiling…',
  'Keyboard occupied.',
  'Nine lives. Zero deadlines.',
  'One more nap before standup.',
  'Squashed a bug. It moved.',
]

export default function Hero() {
  const still = useReducedMotion()
  const word = useRef<HTMLCanvasElement>(null)
  const cat = useRef<HTMLCanvasElement>(null)
  const [clicks, wake] = useState(0)
  const [asleepAt, sleep] = useState(0)
  const awake = clicks !== asleepAt
  useEffect(() => {
    drawWord(word.current!.getContext('2d')!)
  }, [])
  useEffect(() => {
    if (!awake) return
    const timer = setTimeout(() => sleep(clicks), 2700)
    return () => clearTimeout(timer)
  }, [awake, clicks])
  useEffect(() => {
    const pen = cat.current!.getContext('2d')!
    drawCat(pen, awake)
    if (awake || still) return
    let frame = 0
    const timer = setInterval(() => drawCat(pen, false, ++frame), 850)
    return () => clearInterval(timer)
  }, [awake, still])
  return (
    <div className='hero'>
      <div className='title'>
        <h1>
          <canvas ref={word} id='word' width='71' height='10' aria-label='BusyCode'>
            BusyCode
          </canvas>
        </h1>
        <p id='tagline' aria-live='polite'>
          {awake ? jokes[(clicks - 1) % jokes.length] : 'Look busy. Ship nothing.'}
        </p>
      </div>
      <button
        id='cat'
        title='Wake up the intern'
        aria-label='Wake up the intern'
        onClick={() => wake((c) => c + 1)}
      >
        <canvas ref={cat} id='sprite' width='60' height='30' />
      </button>
    </div>
  )
}
