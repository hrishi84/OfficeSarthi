import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatBytes, toolsForFiles } from '../lib/tools'
import { useFiles } from '../lib/files'
import { ToolCard } from './ToolCard'
import { isV2 } from '../lib/ui'
import { Icon } from './Icon'

/** "Choose a file" box. After a pick, it asks what to do and shows only tools that fit the file. */
export function DropZone() {
  const { t } = useTranslation()
  const { files, setFiles } = useFiles()
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const pick = (list: FileList | null) => {
    if (list && list.length) setFiles([...list])
  }

  if (files.length) {
    const tools = toolsForFiles(files)
    return (
      <section className="drop drop--chosen" aria-live="polite">
        <div className="drop__summary">
          <span aria-hidden className="drop__fileicon">{isV2 ? <Icon name="file" /> : '📎'}</span>
          <div>
            <strong>{files.length === 1 ? files[0].name : t('drop.files', { count: files.length })}</strong>
            <span className="muted"> · {formatBytes(files.reduce((s, f) => s + f.size, 0))}</span>
          </div>
          <button className="btn btn--ghost" onClick={() => setFiles([])}>{t('drop.clear')}</button>
        </div>
        {tools.length ? (
          <>
            <h2 className="drop__question">{t('drop.question')}</h2>
            <div className="tool-grid">{tools.map((tool) => <ToolCard key={tool.id} tool={tool} />)}</div>
          </>
        ) : (
          <p className="drop__unsupported">{t('drop.unsupported')}</p>
        )}
      </section>
    )
  }

  return (
    <section
      className={`drop ${dragging ? 'drop--active' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files) }}
    >
      <button className="drop__button" onClick={() => input.current?.click()}>
        <span className="drop__icon" aria-hidden>{isV2 ? <Icon name="upload" size={30} /> : '⬆️'}</span>
        <span className="drop__title">{t('drop.title')}</span>
        <span className="drop__hint">{t('drop.hint')}</span>
      </button>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={(e) => { pick(e.target.files); e.target.value = '' }}
      />
    </section>
  )
}
