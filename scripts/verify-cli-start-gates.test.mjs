import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { profiles, workspacePath } from '../src/profiles.ts'
import { shortcut } from '../src/shortcuts.ts'
import { activeThought, historyLimit, idle, playback } from '../src/simulation/playback.ts'
import { scenarios } from '../src/simulation/scenarios.ts'

const noThinking = { thinkRoll: 0.2, labelRoll: 0 }
const submit = (state, task, now = 0, jitter = 0.5, provider = state.provider, roll = 0) =>
  playback(state, { type: 'submit', provider, task, now, random: 0, jitter, roll, ...noThinking })
const tick = (state, now = state.due, random = 0, jitter = 0.5) =>
  playback(state, { type: 'tick', now, random, jitter, roll: 0, mode: 0, ...noThinking })
const toggle = (state, now) => playback(state, { type: 'toggle', now })

let vite
before(async () => {
  vite = await createServer({
    cacheDir: 'node_modules/.vite-cli-tests',
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
})
after(() => vite.close())

test('each CLI waits for input unless a demo is explicitly requested', async (t) => {
  const { default: Session } = await vite.ssrLoadModule('/src/terminal/Session.tsx')
  for (const [index, profile] of profiles.entries()) {
    await t.test(profile.name, () => {
      const example = scenarios[index]
      const render = (demo) =>
        renderToStaticMarkup(createElement(Session, { profile, example, demo, now: 0, back: () => {} }))
      const waiting = render('')
      assert.ok(waiting.includes(profile.name + ' simulator'))
      assert.ok(waiting.includes(workspacePath))
      assert.match(waiting, /<input [^>]*id="prompt"[^>]*value=""/)
      assert.doesNotMatch(waiting, /<input [^>]*readonly/i)
      assert.match(waiting, /<div [^>]*id="log"><\/div>/)
      assert.ok(render(example.title).includes('<div class="request">' + example.title + '</div>'))
      assert.ok(render('<em>안녕</em>').includes('&lt;em&gt;안녕&lt;/em&gt;'))
    })
  }
})

test('whitespace, the clock and pause keys cannot start an idle session', () => {
  assert.equal(submit(idle, '  '), idle)
  assert.equal(tick(idle, 10000), idle)
  assert.equal(toggle(idle, 100), idle)
})

test('Ultra Thinking uses the native indicator or a temporary OpenCode block', async (t) => {
  const { default: Session } = await vite.ssrLoadModule('/src/terminal/Session.tsx')
  t.mock.method(Math, 'random', () => 0)
  const example = scenarios[0]
  for (const profile of profiles) {
    const html = renderToStaticMarkup(
      createElement(Session, { profile, example, demo: example.title, now: 0, back: () => {} }),
    )
    assert.equal(html.split('Ultra Thinking').length, 2)
    if (profile.id === 'open') {
      assert.ok(html.includes('class="thought"><div>Ultra Thinking</div>'))
      assert.ok(html.includes(example.work + '…'))
      assert.ok(html.includes('class="meter"'))
    } else if (profile.id === 'codex') {
      assert.ok(html.includes('• <b>Ultra Thinking</b>'))
    } else {
      assert.ok(html.includes(profile.spin[0] + ' Ultra Thinking…'))
    }
  }
})

const thinkingTask = (thinkRoll, roll = 0, jitter = 0) =>
  playback(idle, {
    type: 'submit', provider: 'claude', task: 'demo', now: 0, random: 0, jitter, roll, thinkRoll, labelRoll: 0,
  })

test('thinking occupies one existing wait at the start, before an edit or after a failure', () => {
  for (const [chance, roll, expected] of [[0, 0, 0], [0.1999, 0, 1], [0.18, 0.45, 1], [0.19, 0.65, 0]]) {
    let state = thinkingTask(chance, roll)
    const positions = []
    for (const op of [...state.flow, 'note', 'next']) {
      if (activeThought(state)) positions.push(state.step)
      state = tick(state)
      assert.equal(state.entries.at(-1).kind, op)
    }
    assert.deepEqual(positions, [expected])
    assert.equal(activeThought(state), null)
  }
  assert.equal(thinkingTask(0.2).thinkAt, null)
  assert.equal(thinkingTask(0).due, 1000)
  assert.equal(thinkingTask(0, 0, 0.99999).due, 3000)
})

test('a pause preserves the phrase and remaining wait, and a new task cancels it', () => {
  const start = thinkingTask(0)
  const paused = toggle(start, 300)
  assert.equal(activeThought(paused), null)
  const resumed = toggle(paused, 5000)
  assert.equal(activeThought(resumed), 'Ultra Thinking')
  assert.equal(resumed.due, 5700)
  assert.equal(tick(resumed, 5699), resumed)
  assert.equal(activeThought(tick(resumed)), null)
  const replaced = submit(resumed, 'different task', 5050)
  assert.equal(activeThought(replaced), null)
  assert.equal(replaced.due, 5300)
})

test('automatic tasks vary thinking phrases without repeating the last one', () => {
  let state = thinkingTask(0)
  const labels = new Set()
  for (const labelRoll of [0, 0, 0.5, 0.99]) {
    const previous = activeThought(state)
    labels.add(previous)
    while (state.step <= state.flow.length) state = tick(state)
    state = playback(state, {
      type: 'tick', now: state.due, random: 0, jitter: 0.5, roll: 0, mode: 0, thinkRoll: 0, labelRoll,
    })
    assert.ok(activeThought(state))
    assert.notEqual(activeThought(state), previous)
  }
  assert.ok(labels.size >= 3)
})

test('each task gets a new pace, with independent delays for each step', () => {
  const start = submit(idle, 'Fix the flaky tests', 0, 0)
  const later = submit(idle, start.task, 0, 0.9999)
  assert.equal(start.scenario, later.scenario)
  assert.ok(0 < start.due && start.due < later.due && later.due <= 400)

  const durations = [0, 0.9999, 0.5].map((pace) => {
    let state = start
    const firstRead = state.due
    for (const kind of ['read', 'edit', 'test', 'note', 'next']) {
      const now = state.due
      const random = kind === 'read' ? pace : 0
      const early = tick(state, now, random, 0)
      const late = tick(state, now, random, 0.9999)
      assert.equal(early.scenario, late.scenario)
      assert.ok(now < early.due && early.due < late.due && late.due - now <= 2250)
      if (kind === 'note') assert.ok(early.due - now >= 1200)
      state = tick(state, now, random)
      assert.equal(state.entries.at(-1).kind, kind)
    }
    return state.due - firstRead
  })
  const [fast, slow, medium] = durations
  assert.ok(fast < medium && medium < slow && slow > fast * 1.7)
})

test('each CLI rotates through different openings, repairs and reviews', () => {
  const catalogs = new Set()
  for (const { id } of profiles) {
    let state = submit(idle, 'start', 0, 0.5, id)
    const seen = new Set()
    const openings = new Set()
    for (let i = 0; i < 5; i++) {
      const { flow, scenario } = state
      seen.add(flow.join(' '))
      openings.add(flow[0])
      assert.ok(flow.includes('test'))
      if (flow.includes('fail')) {
        assert.ok(flow.indexOf('edit') > flow.indexOf('fail'))
        assert.ok(flow.indexOf('test') > flow.indexOf('edit'))
      }
      for (const kind of [...flow, 'note', 'next']) {
        state = tick(state)
        assert.equal(state.entries.at(-1).kind, kind)
      }
      assert.equal(state.files.includes(scenario.path), flow.includes('edit'))
      assert.notEqual(state.flow[0], flow[0])
    }
    assert.equal(seen.size, 5)
    assert.equal(openings.size, 5)
    assert.ok(openings.has('fail'))
    assert.ok([...seen].some((flow) => flow.includes('diff') && !flow.includes('edit')))
    catalogs.add([...seen].sort().join('|'))
    const alternate = submit(idle, 'start', 0, 0.5, id, 0.9999)
    assert.notEqual(alternate.flow[0], [...openings][0])
  }
  assert.equal(catalogs.size, profiles.length)
})

test('all four transcripts show plans, failed checks and pending diffs', async () => {
  const { default: Transcript } = await vite.ssrLoadModule('/src/terminal/Transcript.tsx')
  for (const { id } of profiles) {
    let state = submit(idle, 'demo', 0, 0.5, id)
    for (let i = 0; i < 5; i++) {
      const { flow, scenario } = state
      const offset = state.entries.length
      for (let step = 0; step < flow.length + 2; step++) state = tick(state)
      const entries = state.entries.slice(offset, -1)
      const html = renderToStaticMarkup(createElement(Transcript, { provider: id, entries }))
      assert.ok(html.includes(scenario.path))
      assert.ok(html.includes(scenario.result))
      assert.equal(html.includes('class="plan"'), flow.includes('plan'))
      assert.equal(html.includes('Expected'), flow.includes('fail'))
      assert.equal(html.includes('git diff --stat'), flow.includes('stat'))
      assert.equal(html.includes('class="patch"'), flow.includes('diff') || !flow.includes('stat'))
    }
  }
})

test('only active time counts toward a pending event and the displayed duration', () => {
  const start = submit(idle, '테스트 해줘')
  assert.equal(start.entries[0].text, '테스트 해줘')
  const pause = toggle(start, 200)
  assert.equal(tick(pause, 40000), pause)
  const resume = submit(pause, '', 40200)
  assert.equal(resume.due, 40000 + start.due)
  assert.equal(tick(resume, resume.due - 1), resume)
  const read = tick(resume)
  assert.equal(read.entries.at(-1).seconds, 0)
  assert.equal(read.entries.at(-1).kind, 'read')
  assert.equal(tick(read, resume.due), read)
  assert.deepEqual(tick(read).files, [start.scenario.path])
})

test('a new prompt supersedes pending events without clearing previous output', () => {
  const first = submit(idle, 'first')
  const second = submit(first, 'second', first.due - 1)
  assert.notEqual(second.scenario, first.scenario)
  assert.equal(tick(second, first.due), second)
  assert.deepEqual(
    tick(second).entries.map((e) => e.kind),
    ['request', 'request', second.flow[0]],
  )
  assert.equal(tick(second).entries.at(-1).scenario, second.scenario)
})

test('automatic play uses the full catalog before repeating and caps retained output', () => {
  const first = scenarios.at(-1)
  let state = submit(idle, first.title)
  assert.equal(state.scenario, first)
  const titles = []
  for (let i = 0; i < scenarios.length * 2; i++) {
    const current = state.scenario
    assert.notEqual(current.title, titles.at(-1))
    titles.push(current.title)
    for (const kind of [...state.flow, 'note', 'next']) {
      state = tick(state, state.due, i < scenarios.length - 1 ? 0.999 : 0)
      const last = state.entries.at(-1)
      assert.equal(last.kind, kind)
      assert.equal(last.scenario, kind === 'next' ? state.scenario : current)
      assert.ok(state.entries.length <= historyLimit)
    }
  }
  assert.equal(new Set(titles.slice(0, scenarios.length)).size, scenarios.length)
  assert.equal(new Set(titles.slice(scenarios.length)).size, scenarios.length)
  assert.equal(state.entries.length, historyLimit)
  assert.equal(new Set(state.entries.map((e) => e.id)).size, historyLimit)
})

test('IME composition and question marks in prompts do not trigger shortcuts', () => {
  for (const { id } of profiles) {
    for (const key of ['Enter', 'Escape', 'Tab', '?']) {
      assert.equal(shortcut({ key, isComposing: true }, id, true), undefined)
      assert.equal(shortcut({ key, keyCode: 229 }, id, true), undefined)
    }
    assert.equal(shortcut({ key: '?' }, id, true, false), undefined)
    assert.equal(shortcut({ key: 'Enter' }, id, true), 'submit')
    assert.equal(shortcut({ key: 'Enter' }, id, false), undefined)
    assert.equal(shortcut({ key: 'Escape' }, id, true), 'interrupt')
  }
})
test('mode cycling leaves the opposite tab direction available for navigation', () => {
  for (const { id } of profiles) {
    assert.equal(shortcut({ key: 'Tab' }, id, true), id === 'open' ? 'cycle' : undefined)
    assert.equal(
      shortcut({ key: 'Tab', shiftKey: true }, id, true),
      ['claude', 'gemini'].includes(id) ? 'cycle' : undefined,
    )
  }
})

const src = new URL('../src/', import.meta.url)
const modules = (await readdir(src, { recursive: true })).filter((path) => /\.tsx?$/.test(path))
const appSource = (await Promise.all(modules.map((path) => readFile(new URL(path, src), 'utf8')))).join('\n')

test('app does not personalize CLI screens from URL query parameters', () => {
  assert.doesNotMatch(appSource, /URLSearchParams|location\.search|displayName=/)
})
test('fake CLI providers only use neutral workspace paths', () => {
  assert.equal(workspacePath, '~/workspace')
  assert.doesNotMatch(appSource, /~\/Desktop\b|\/Users\/|Desktop\/job\b|monklabs\/busycode\b|~\/\.\.\//)
})
