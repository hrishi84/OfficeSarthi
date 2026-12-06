import { useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useFiles } from '../../lib/files'
import { fileKind, formatBytes } from '../../lib/tools'
import { useImage } from './useImage'
import type { LoadedImage } from '../../lib/image'

/**
 * Shared frame for every photo tool: pick a photo, show it, then render the tool's own controls.
 * Picks up a photo already chosen on the home screen.
 */
export function ImageTool({ children }: { children: (img: LoadedImage, url: string, reset: () => void) => ReactNode }) {
  const { t } = useTranslation()
  const { files, setFiles } = useFiles()
  const file = files.find((f) => fileKind(f) === 'image')
  const state = useImage(file)
  const input = useRef<HTMLInputElement>(null)
  const reset = () => setFiles([])

  const picker = (
    <>
      <button className="drop__button" onClick={() => input.current?.click()}>
        <span className="drop__icon" aria-hidden>🖼️</span>
        <span className="drop__title">{t('img.pick')}</span>
        <span className="drop__hint">{t('img.pickHint')}</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => { if (e.target.files?.length) setFiles([e.target.files[0]]); e.target.value = '' }}
      />
    </>
  )

  if (state.status === 'empty') return picker
  if (state.status === 'loading') return <div className="panel center">⏳ {t('img.loading')}</div>
  if (state.status === 'error')
    return (
      <>
        <div className="alert">⚠️ {t('img.loadError')}</div>
        {picker}
      </>
    )

  const { image, url } = state
  return (
    <div className="image-tool">
      <div className="panel source">
        <img src={url} alt="" className="source__img" />
        <div className="source__info">
          <strong className="break">{image.file.name}</strong>
          <span className="muted">
            {formatBytes(image.file.size)} · {image.width} × {image.height}
          </span>
          <button className="btn btn--ghost btn--small" onClick={reset}>{t('img.another')}</button>
        </div>
      </div>
      {children(image, url, reset)}
    </div>
  )
}
