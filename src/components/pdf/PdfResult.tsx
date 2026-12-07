import { useTranslation } from 'react-i18next'
import { formatBytes } from '../../lib/tools'
import { useObjectUrl } from '../image/useImage'

/** Finished PDF: size, page count, and Save / Open / Share. */
export function PdfResult({ blob, name, pages, originalSize, note }: { blob: Blob; name: string; pages: number; originalSize?: number; note?: string }) {
  const { t } = useTranslation()
  const url = useObjectUrl(blob)
  const file = new File([blob], name, { type: 'application/pdf' })
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
  const pct = originalSize ? Math.round(((originalSize - blob.size) / originalSize) * 100) : 0
  return (
    <section className="panel result" aria-live="polite">
      <h2 className="result__title">✅ {t('scan.pdfReady')}</h2>
      <dl className="result__stats">
        <div><dt>{t('scan.pagesLabel')}</dt><dd>{pages}</dd></div>
        <div><dt>{t('img.size')}</dt><dd>{formatBytes(blob.size)}{pct >= 1 && <span className="good"> · {t('img.smaller', { percent: pct })}</span>}</dd></div>
      </dl>
      {note && <p className="alert alert--info">ℹ️ {note}</p>}
      <p className="muted break">📄 {name}</p>
      <div className="result__actions">
        <a className="btn btn--primary btn--big" href={url} download={name}>⬇️ {t('scan.savePdf')}</a>
        {url && <a className="btn btn--ghost btn--big" href={url} target="_blank" rel="noreferrer">👁️ {t('scan.open')}</a>}
        {canShare && <button className="btn btn--ghost btn--big" onClick={() => navigator.share({ files: [file] }).catch(() => {})}>📤 {t('img.share')}</button>}
      </div>
    </section>
  )
}
