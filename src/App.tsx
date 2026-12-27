import { useState } from 'react'
import './App.css'
import Launcher from './launcher/Launcher'
import { profiles } from './profiles'
import { scenarios } from './simulation/scenarios'
import Session from './terminal/Session'

export default function App() {
  const [selected, select] = useState(0)
  const [examples, setExamples] = useState(() => scenarios.slice(0, profiles.length))
  const [session, setSession] = useState<{ demo: string; now: number } | null>(null)
  const [returning, setReturning] = useState(false)
  function shuffle() {
    const pool = scenarios.filter((s) => !examples.includes(s))
    const next = pool[Math.floor(Math.random() * pool.length)]
    setExamples(examples.map((s, i) => (i === selected ? next : s)))
  }
  function launch(index: number, demo: boolean) {
    select(index)
    setSession({ demo: demo ? examples[index].title : '', now: performance.now() })
  }
  if (session)
    return (
      <Session
        profile={profiles[selected]}
        example={examples[selected]}
        {...session}
        back={() => {
          setSession(null)
          setReturning(true)
        }}
      />
    )
  return <Launcher {...{ selected, select, launch, shuffle, returning }} example={examples[selected]} />
}
