import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { profiles, workspacePath } from '../src/profiles.ts'
import { shortcut } from '../src/shortcuts.ts'
import { historyLimit, idle, playback } from '../src/simulation/playback.ts'
import { scenarios } from '../src/simulation/scenarios.ts'

const submit = (state, task, now = 0) => playback(state, { type: 'submit', task, now, random: 0 })
const tick = (state, now = state.due, random = 0) => playback(state, { type: 'tick', now, random, mode: 0 })
const toggle = (state, now) => playback(state, { type: 'toggle', now })

test('each CLI waits for input unless a demo is explicitly requested', async (t) => {
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => vite.close())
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

test('only active time counts toward a pending event and the displayed duration', () => {
  const start = submit(idle, '테스트 해줘')
  assert.equal(start.entries[0].text, '테스트 해줘')
  const pause = toggle(start, 200)
  assert.equal(tick(pause, 40000), pause)
  const resume = submit(pause, '', 40200)
  assert.equal(resume.due, 40450)
  assert.equal(tick(resume, 40449), resume)
  const read = tick(resume)
  assert.equal(read.entries.at(-1).seconds, 0)
  assert.equal(read.entries.at(-1).kind, 'read')
  assert.equal(tick(read, resume.due), read)
  assert.deepEqual(tick(read).files, [start.scenario.path])
})

test('a new prompt supersedes pending events without clearing previous output', () => {
  const first = submit(idle, 'first')
  const second = submit(first, 'second', 300)
  assert.notEqual(second.scenario, first.scenario)
  assert.equal(tick(second, first.due), second)
  assert.deepEqual(
    tick(second).entries.map((e) => e.kind),
    ['request', 'request', 'read'],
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
    for (const kind of ['read', 'edit', 'test', 'note', 'next']) {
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
