import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatBytes } from '../lib/tools'
import { baseName, describePages, parsePages, pickPages, type OpenedPdf } from '../lib/pdfTools'
import { PdfTool } from '../components/pdf/PdfTool'
import { PdfResult } from '../components/pdf/PdfResult'
import { useObjectUrl } from '../components/image/useImage'
import { Choices, Failed, NumberField, RunButton, useJob } from './common'

type Mode = 'pick' | 'each' | 'every'
type Part = { blob: Blob; name: string; pages: number }

function Split({ pdf }: { pdf: OpenedPdf }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<Mode>('pick')
  const [text, setText] = useState('')
  const [every, setEvery] = useState(2)
  const job = useJob<Part[]>()
  const base = baseName(pdf.file.name)
  const picked = mode === 'pick' ? parsePages(text, pdf.pages) : null
  const badText = mode === 'pick' && text.trim() !== '' && !picked

  const groups = (): number[][] => {
    const all = [...Array(pdf.pages).keys()]
    if (mode === 'pick') return picked ? [picked] : []
    const size = mode === 'each' ? 1 : Math.max(1, every)
    const out: number[][] = []
    for (let i = 0; i < all.length; i += size) out.push(all.slice(i, i + size))
    return out
  }
  const count = groups().length

  const go = () => job.run(async () => {
    const parts: Part[] = []
    for (const g of groups()) {
      parts.push({ blob: await pickPages(pdf, g), name: `${base}-p${describePages(g)}.pdf`, pages: g.length })
    }
    return parts
  })

  return (
    <>
      <div className="panel controls">
        <Choices<Mode>
          label={t('split.how')}
          value={mode}
          options={[
            { value: 'pick', label: t('split.pick'), hint: t('split.pickHint') },
            { value: 'each', label: t('split.each'), hint: t('split.eachHint', { count: pdf.pages }) },
            { value: 'every', label: t('split.every'), hint: t('split.everyHint') },
          ]}
          onChange={(m) => { job.clear(); setMode(m) }}
        />
        {mode === 'pick' && (
          <label className="field">
            <span>{t('split.pagesLabel')}</span>
            <span className="field__input">
              <input value={text} inputMode="text" placeholder={t('split.example')} onChange={(e) => { job.clear(); setText(e.target.value) }} aria-invalid={badText} />
            </span>
            <small className="muted">{t('split.pagesHelp', { count: pdf.pages })}</small>
          </label>
        )}
        {badText && <p className="alert">⚠️ {t('split.badPages', { count: pdf.pages })}</p>}
        {mode === 'every' && (
          <NumberField label={t('split.everyLabel')} value={every} onChange={(n) => { job.clear(); setEvery(n) }} suffix={t('split.pagesSuffix')} />
        )}
        {mode !== 'pick' && count > 0 && <p className="muted">{t('split.willMake', { count })}</p>}
        <RunButton busy={job.busy} label={`✂️ ${t('split.button')}`} onClick={go} disabled={count === 0 || (mode === 'every' && !(every > 0))} />
        <Failed show={job.failed} />
      </div>
      {job.result && (job.result.length === 1 ? <PdfResult {...job.result[0]} /> : <Parts parts={job.result} zipName={`${base}-split.zip`} />)}
    </>
  )
}

function PartRow({ part, i }: { part: Part; i: number }) {
  const { t } = useTranslation()
  const url = useObjectUrl(part.blob)
  return (
    <li className="file-row">
      <span className="page-card__num file-row__num">{i + 1}</span>
      <div className="file-row__text">
        <strong className="break">{part.name}</strong>
        <span className="muted">{t('scan.pages', { count: part.pages })} · {formatBytes(part.blob.size)}</span>
      </div>
      <a className="btn btn--ghost" href={url} download={part.name}>⬇️ {t('split.save')}</a>
    </li>
  )
}

function Parts({ parts, zipName }: { parts: Part[]; zipName: string }) {
  const { t } = useTranslation()
  const zip = useJob<Blob>()
  const zipUrl = useObjectUrl(zip.result)
  const makeZip = () => zip.run(async () => {
    const { zipSync } = await import('fflate')
    const entries: Record<string, [Uint8Array, { level: 0 }]> = {}
    for (const p of parts) entries[p.name] = [new Uint8Array(await p.blob.arrayBuffer()), { level: 0 }]
    return new Blob([zipSync(entries) as BlobPart], { type: 'application/zip' })
  })
  return (
    <section className="panel result" aria-live="polite">
      <h2 className="result__title">✅ {t('split.ready', { count: parts.length })}</h2>
      <ol className="file-rows">{parts.map((p, i) => <PartRow key={p.name} part={p} i={i} />)}</ol>
      {zip.result && zipUrl ? (
        <a className="btn btn--primary btn--big" href={zipUrl} download={zipName}>🗂️ {t('split.saveZip')} · {formatBytes(zip.result.size)}</a>
      ) : (
        <RunButton busy={zip.busy} label={`🗂️ ${t('split.makeZip')}`} onClick={makeZip} />
      )}
      <p className="muted">{t('split.zipHint')}</p>
    </section>
  )
}

export default function SplitPdf() {
  return <PdfTool>{(pdf) => <Split key={pdf.file.name + pdf.file.size} pdf={pdf} />}</PdfTool>
}
