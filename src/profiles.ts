const spinner = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏'
export const profiles = [
  {
    id: 'claude',
    name: 'Claude Code',
    cmd: 'claude',
    accent: '#f59872',
    bullet: '●',
    spin: '✻✳✢✶',
    prompt: '❯',
    modes: ['⏵⏵ auto mode on', '⏵⏵ accept edits on', '⏸ plan mode on', 'default mode'],
  },
  {
    id: 'codex',
    name: 'Codex',
    cmd: 'codex',
    accent: '#95d7ff',
    bullet: '•',
    spin: spinner,
    prompt: '›',
    modes: [],
  },
  {
    id: 'gemini',
    name: 'Gemini CLI',
    cmd: 'gemini',
    accent: '#98baff',
    bullet: '✦',
    spin: spinner,
    prompt: '>',
    modes: [
      'Shift+Tab to accept edits',
      'auto-accept edits · Shift+Tab to plan',
      'plan · Shift+Tab to manual',
    ],
  },
  {
    id: 'open',
    name: 'OpenCode',
    cmd: 'opencode',
    accent: '#f1b987',
    bullet: '#',
    spin: '▖▘▝▗',
    prompt: '',
    modes: ['Build', 'Plan'],
  },
] as const
export type Profile = (typeof profiles)[number]
export type Provider = Profile['id']
export const workspacePath = '~/workspace'
