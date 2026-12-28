import { taskLabel } from '../simulation/flows'
import { workspacePath } from '../profiles'
import type { Playback } from '../simulation/playback'

export default function OpenSidebar({ state }: { state: Playback }) {
  const { task, files, scenario, tokens, flow, step } = state
  return (
    <aside id='side'>
      <b id='openTitle'>{task}</b>
      <section>
        <b>Context</b>
        <div>
          {tokens.toLocaleString('en-US')} tokens
          <br />
          {Math.min(99, Math.round(tokens / 2000))}% used
        </div>
      </section>
      <section>
        <b>Todo</b>
        {flow.map((op, i) => (
          <div key={op} className={i < step ? 'done' : i === step ? 'now' : ''}>
            {i < step ? '☑ ' : i === step ? '◉ ' : '☐ '}
            {taskLabel(op, scenario)}
          </div>
        ))}
      </section>
      {files.length > 0 && (
        <section>
          <b>Modified Files</b>
          {files.map((file) => (
            <div key={file}>
              {file}
              <span className='ok'> +1</span>
              <span className='red'> -1</span>
            </div>
          ))}
        </section>
      )}
      <div className='sidePath'>
        {workspacePath} <span className='muted'>:main</span>
      </div>
    </aside>
  )
}
