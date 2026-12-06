import { useTranslation } from 'react-i18next'
import { formatBytes } from '../../lib/tools'
import { useObjectUrl } from './useImage'
import { currentTool, track } from '../../lib/analytics'
import { useEffect } from 'react'

export type ImageResult = { blob: Blob; name: string; width: number; height: number; note?: string }

/** Shows the finished photo with Save and Share buttons. */
export function Result({ result, originalSize }: { result: ImageResult; originalSize: number }) {
  const { t } = useTranslation()
  const url = useObjectUrl(result.blob)
  useEffect(() => { track('result', { tool: currentTool() }) }, [result])
  const file = new File([result.blob], result.name, { type: result.blob.type })
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
  const saved = originalSize - result.blob.size
  const pct = Math.round((saved / originalSize) * 100)

  return (
    <section className="panel result" aria-live="polite">
      <h2 className="result__title">✅ {t('img.ready')}</h2>
      {url && <img src={url} alt="" className="result__img checker" />}
      <dl className="result__stats">
        <div><dt>{t('img.size')}</dt><dd>{formatBytes(result.blob.size)}{pct >= 1 && <span className="good"> · {t('img.smaller', { percent: pct })}</span>}</dd></div>
        <div><dt>{t('img.dimensions')}</dt><dd>{result.width} × {result.height}</dd></div>
      </dl>
      {result.note && <p className="alert alert--info">{result.note}</p>}
      <div className="result__actions">
        <a className="btn btn--primary btn--big" href={url} download={result.name} onClick={() => track('save', { tool: currentTool() })}>⬇️ {t('img.save')}</a>
        {canShare && (
          <button
            className="btn btn--ghost btn--big"
            onClick={() => { track('share', { tool: currentTool() }); navigator.share({ files: [file] }).catch(() => {}) }}
          >
            📤 {t('img.share')}
          </button>
        )}
      </div>
    </section>
  )
}
