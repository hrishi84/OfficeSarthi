import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { GROUPS, groupHref } from '../../lib/groups'
import { navigate } from '../../lib/router'
import { useFiles } from '../../lib/files'
import { Icon } from '../Icon'
import { DropZone } from '../DropZone'

/** Task-first home: a greeting, four big choices, and a quiet "choose a file" for people who start from a file. */
export function HomeV2() {
  const { t } = useTranslation()
  const { files, setFiles } = useFiles()
  const input = useRef<HTMLInputElement>(null)
  // Show "what do you want to do with this file?" only for a file picked here, not one left over from a tool.
  const [picked, setPicked] = useState(false)
  const pick = (list: FileList | null) => { if (list?.length) { setFiles([...list]); setPicked(true) } }

  if (picked && files.length) return <main className="page"><DropZone /></main>

  return (
    <main className="page v2-home">
      <div>
        <p className="v2-hello">{t('v2.hello')}</p>
        <h1 className="v2-title">{t('v2.question')}</h1>
      </div>
      <nav className="v2-tasks" aria-label={t('home.allTools')}>
        {GROUPS.map((g) => (
          <a key={g.id} href={`#${groupHref(g)}`} className="v2-task" onClick={(e) => { e.preventDefault(); navigate(groupHref(g)) }}>
            <span className="v2-task__icon"><Icon name={g.icon} size={26} /></span>
            <span className="v2-task__text">
              <span className="v2-task__title">{t(`v2.groups.${g.id}.title`)}</span>
              <span className="v2-task__desc">{t(`v2.groups.${g.id}.desc`)}</span>
            </span>
            <Icon name="chevron" size={18} strokeWidth={2} className="v2-chevron" />
          </a>
        ))}
      </nav>
      <button
        className="v2-file"
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files) }}
      >
        <Icon name="upload" size={20} /> {t('v2.startFromFile')}
      </button>
      <input ref={input} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
      <p className="v2-privacy"><Icon name="lock" size={18} /> {t('v2.privacy')}</p>
    </main>
  )
}
