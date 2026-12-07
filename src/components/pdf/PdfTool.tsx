import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useFiles } from '../../lib/files'
import { fileKind, formatBytes } from '../../lib/tools'
import { openForDrawing, openPdf, PdfLockedError, thumbnail, type OpenedPdf } from '../../lib/pdfTools'

const ACCEPT = '.pdf,application/pdf'

/** Big "Choose PDF" button with its hidden file input. */
export function PdfPicker({ multiple, onPick, label, hint }: { multiple?: boolean; onPick: (f: File[]) => void; label?: string; hint?: string | null }) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button className="drop__button" onClick={() => input.current?.click()}>
        <span className="drop__icon" aria-hidden>📄</span>
        <span className="drop__title">{label ?? t(multiple ? 'pdf.pickMany' : 'pdf.pick')}</span>
        {hint !== null && <span className="drop__hint">{hint ?? t(multiple ? 'pdf.pickManyHint' : 'pdf.pickHint')}</span>}
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        hidden
        onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) onPick(l) }}
      />
    </>
  )
}

export function PdfError({ error }: { error: 'locked' | 'open' | null }) {
  const { t } = useTranslation()
  if (!error) return null
  return <p className="alert">{error === 'locked' ? `🔒 ${t('pdf.locked')}` : `⚠️ ${t('pdf.openError')}`}</p>
}

type State = { status: 'empty' } | { status: 'loading' } | { status: 'error'; error: 'locked' | 'open' } | { status: 'ready'; pdf: OpenedPdf }

/**
 * Shared frame for single-PDF tools: pick a PDF (or use the one chosen on the home screen),
 * open it, show its name, size and page count, then render the tool's own controls.
 */
export function PdfTool({ children }: { children: (pdf: OpenedPdf) => ReactNode }) {
  const { t } = useTranslation()
  const { files, setFiles } = useFiles()
  const file = files.find((f) => fileKind(f) === 'pdf')
  const [state, setState] = useState<State>({ status: 'empty' })

  useEffect(() => {
    if (!file) { setState({ status: 'empty' }); return }
    let cancelled = false
    setState({ status: 'loading' })
    openPdf(file).then(
      (pdf) => { if (!cancelled) setState({ status: 'ready', pdf }) },
      (e) => { if (!cancelled) setState({ status: 'error', error: e instanceof PdfLockedError ? 'locked' : 'open' }) },
    )
    return () => { cancelled = true }
  }, [file])

  const picker = <PdfPicker onPick={(l) => setFiles([l[0]])} />
  if (state.status === 'empty') return picker
  if (state.status === 'loading') return <div className="panel center">⏳ {t('pdf.loading')}</div>
  if (state.status === 'error') return <><PdfError error={state.error} />{picker}</>

  const { pdf } = state
  return (
    <div className="image-tool">
      <div className="panel source">
        <span className="pdf-icon" aria-hidden>📄</span>
        <div className="source__info">
          <strong className="break">{pdf.file.name}</strong>
          <span className="muted">{formatBytes(pdf.file.size)} · {t('scan.pages', { count: pdf.pages })}</span>
          <button className="btn btn--ghost btn--small" onClick={() => setFiles([])}>{t('pdf.another')}</button>
        </div>
      </div>
      {children(pdf)}
    </div>
  )
}

/** Small pictures of each page, drawn one by one so the first ones show quickly. */
export function useThumbnails(pdf: OpenedPdf | null, size = 220): (string | undefined)[] {
  const [thumbs, setThumbs] = useState<(string | undefined)[]>([])
  useEffect(() => {
    if (!pdf) return
    let cancelled = false
    const made: string[] = []
    setThumbs(new Array(pdf.pages).fill(undefined))
    ;(async () => {
      try {
        const { doc, close } = await openForDrawing(pdf.bytes)
        for (let n = 1; n <= doc.numPages && !cancelled; n++) {
          const url = await thumbnail(doc, n, size)
          if (cancelled) { URL.revokeObjectURL(url); break }
          made.push(url)
          setThumbs((prev) => { const c = [...prev]; c[n - 1] = url; return c })
        }
        await close()
      } catch (e) { console.error(e) }
    })()
    return () => { cancelled = true; made.forEach((u) => URL.revokeObjectURL(u)) }
  }, [pdf, size])
  return thumbs
}
