import type { Provider } from './profiles'

type Key = Pick<
  KeyboardEvent,
  'key' | 'keyCode' | 'isComposing' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'
>
export function shortcut(e: Key, provider?: Provider, typing = false, empty = true) {
  const { key, ctrlKey, metaKey, altKey, shiftKey } = e
  if (e.isComposing || e.keyCode === 229 || key === 'Process' || altKey) return
  if ((ctrlKey || metaKey) && key === 'Enter') return 'fullscreen'
  if (metaKey) return
  if (ctrlKey) {
    if (!provider) return
    if (key === 'b') return 'back'
    if (key === 'p' && provider === 'open') return 'help'
    if (key === '.') return 'pause'
    if (key === 'c') return 'interrupt'
    return
  }
  if (key === '?' && (!typing || empty)) return 'help'
  if (!provider) {
    if (key === 'ArrowDown' || key === 'ArrowUp' || /^[1-4]$/.test(key)) return 'select'
    if (key === 'Enter' || key === ' ') return 'launch'
    return
  }
  if (key === 'Escape') return 'interrupt'
  if (!typing) return
  if (key === 'Enter') return 'submit'
  if (key === 'Tab' && (provider === 'open' ? !shiftKey : shiftKey && provider !== 'codex')) return 'cycle'
}
