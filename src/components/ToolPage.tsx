import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import { useTranslation } from 'react-i18next'
import { toolById, formatBytes } from '../lib/tools'
import { navigate } from '../lib/router'
import { useFiles } from '../lib/files'
import { PrivacyBadge } from './Header'

/** Tools that are built. Each loads only when opened, which keeps the home screen fast on slow phones. */
const BUILT: Record<string, LazyExoticComponent<ComponentType>> = {
  scan: lazy(() => import('../tools/Scan')),
  imagesToPdf: lazy(() => import('../tools/ImagesToPdf')),
  compressImage: lazy(() => import('../tools/CompressImage')),
  resizeImage: lazy(() => import('../tools/ResizeImage')),
  cropImage: lazy(() => import('../tools/CropImage')),
  convertImage: lazy(() => import('../tools/ConvertImage')),
  formPhoto: lazy(() => import('../tools/FormPhoto')),
  mergePdf: lazy(() => import('../tools/MergePdf')),
  splitPdf: lazy(() => import('../tools/SplitPdf')),
  organizePdf: lazy(() => import('../tools/OrganizePdf')),
  compressPdf: lazy(() => import('../tools/CompressPdf')),
}

/** Shell every tool page shares. Each tool's own UI replaces the placeholder in later steps. */
export function ToolPage({ id }: { id: string }) {
  const { t } = useTranslation()
  const { files } = useFiles()
  const tool = toolById(id)
  if (!tool) return null
  const Built = BUILT[tool.id]
  return (
    <main className="page tool-page">
      <button className="btn btn--ghost back" onClick={() => navigate('/')}>← {t('tool.back')}</button>
      <div className={`tool-page__head tool-card--${tool.category}`}>
        <span className="tool-page__icon" aria-hidden>{tool.icon}</span>
        <div>
          <h1>{t(`tools.${tool.id}.title`)}</h1>
          <p className="muted">{t(`tools.${tool.id}.desc`)}</p>
        </div>
      </div>
      {!Built && files.length > 0 && (
        <ul className="file-list" aria-label={t('tool.selectedFile')}>
          {files.map((f, i) => (
            <li key={i}>📎 {f.name} <span className="muted">· {formatBytes(f.size)}</span></li>
          ))}
        </ul>
      )}
      {Built ? (
        <Suspense fallback={<div className="panel center">⏳</div>}>
          <Built />
        </Suspense>
      ) : (
        <div className="placeholder">🚧 {t('tool.comingSoon')}</div>
      )}
      <PrivacyBadge />
    </main>
  )
}
