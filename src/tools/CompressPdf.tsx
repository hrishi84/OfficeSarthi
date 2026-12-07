import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatBytes } from '../lib/tools'
import { baseName, compressPdf, type OpenedPdf } from '../lib/pdfTools'
import { PdfTool } from '../components/pdf/PdfTool'
import { PdfResult } from '../components/pdf/PdfResult'
import { Choices, Failed, NumberField, useJob } from './common'

const PRESETS = [100, 200, 500, 1000, 2000]
const label = (kb: number) => (kb >= 1000 && kb % 1000 === 0 ? `${kb / 1000} MB` : `${kb} KB`)

function Compress({ pdf }: { pdf: OpenedPdf }) {
  const { t } = useTranslation()
  const [kb, setKb] = useState(() => PRESETS.find((p) => p * 1000 < pdf.file.size * 0.7) ?? 100)
  const [custom, setCustom] = useState(false)
  const [progress, setProgress] = useState(0)
  const job = useJob<{ blob: Blob; name: string; pages: number; note?: string }>()
  // Some portals count 1 KB as 1000 bytes, so aim under that stricter limit.
  const max = kb * 1000
  const alreadySmall = pdf.file.size <= max

  const go = () => job.run(async () => {
    setProgress(0)
    const r = await compressPdf(pdf, max, (done, total) => setProgress(Math.round((done / total) * 100)))
    const note = !r.reached
      ? t('compressPdf.notReached', { size: label(kb), got: formatBytes(r.blob.size) })
      : r.flattened ? t('compressPdf.flattened') : undefined
    return { blob: r.blob, name: `${baseName(pdf.file.name)}-${kb}kb.pdf`, pages: pdf.pages, note }
  })

  return (
    <>
      <div className="panel controls">
        <Choices
          label={t('compressPdf.target')}
          value={custom ? -1 : kb}
          options={[...PRESETS.map((v) => ({ value: v, label: label(v) })), { value: -1, label: t('compress.other') }]}
          onChange={(v) => { job.clear(); if (v === -1) setCustom(true); else { setCustom(false); setKb(v) } }}
        />
        {custom && <NumberField label={t('compress.customLabel')} value={kb} onChange={(n) => { job.clear(); setKb(n) }} suffix="KB" />}
        {alreadySmall && <p className="alert alert--info">ℹ️ {t('compressPdf.alreadySmall', { size: label(kb) })}</p>}
        <p className="muted">{t('compressPdf.howItWorks')}</p>
        <button className="btn btn--primary btn--big btn--block" onClick={go} disabled={job.busy || !(kb > 0)}>
          {job.busy ? `⏳ ${t('img.working')} ${progress ? `${progress}%` : ''}` : `🗜️ ${t('compressPdf.button')}`}
        </button>
        {job.busy && <progress className="progress" max={100} value={progress} />}
        <Failed show={job.failed} />
      </div>
      {job.result && <PdfResult {...job.result} originalSize={pdf.file.size} />}
    </>
  )
}

export default function CompressPdf() {
  return <PdfTool>{(pdf) => <Compress key={pdf.file.name + pdf.file.size} pdf={pdf} />}</PdfTool>
}
