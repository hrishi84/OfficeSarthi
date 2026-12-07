import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { baseName, pickPages, type OpenedPdf } from '../lib/pdfTools'
import { PdfTool, useThumbnails } from '../components/pdf/PdfTool'
import { PdfResult } from '../components/pdf/PdfResult'
import { Failed, RunButton, useJob } from './common'

type Pg = { src: number; turns: number }

function Organize({ pdf }: { pdf: OpenedPdf }) {
  const { t } = useTranslation()
  const start = () => [...Array(pdf.pages).keys()].map((src) => ({ src, turns: 0 }))
  const [pages, setPages] = useState<Pg[]>(start)
  const thumbs = useThumbnails(pdf)
  const job = useJob<{ blob: Blob; name: string; pages: number }>()
  const update = (p: Pg[]) => { job.clear(); setPages(p) }
  const changed = pages.length !== pdf.pages || pages.some((p, i) => p.src !== i || p.turns % 4)

  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= pages.length) return
    const c = [...pages]; [c[i], c[j]] = [c[j], c[i]]; update(c)
  }
  const turn = (i: number) => update(pages.map((p, k) => (k === i ? { ...p, turns: p.turns + 1 } : p)))
  const remove = (i: number) => update(pages.filter((_, k) => k !== i))

  const go = () => job.run(async () => ({
    blob: await pickPages(pdf, pages.map((p) => p.src), pages.map((p) => p.turns)),
    name: `${baseName(pdf.file.name)}-edited.pdf`,
    pages: pages.length,
  }))

  return (
    <>
      <p className="alert alert--info">👆 {t('organize.hint')}</p>
      <section className="panel">
        <div className="pages__head">
          <h2 className="pages__title">{t('scan.pages', { count: pages.length })}</h2>
          <div className="pages__tools">
            <button className="btn btn--ghost btn--small" onClick={() => update(pages.map((p) => ({ ...p, turns: p.turns + 1 })))}>↻ {t('organize.turnAll')}</button>
            {changed && <button className="btn btn--ghost btn--small" onClick={() => update(start())}>↺ {t('organize.reset')}</button>}
          </div>
        </div>
        {pages.length === 0 && <p className="alert">⚠️ {t('organize.noPages')}</p>}
        <ol className="pages">
          {pages.map((p, i) => (
            <li key={p.src} className="page-card">
              <span className="page-card__num">{i + 1}</span>
              <div className="page-card__thumb">
                {thumbs[p.src]
                  ? <img src={thumbs[p.src]} alt={t('scan.pageN', { n: p.src + 1 })} style={{ transform: `rotate(${(p.turns % 4) * 90}deg)${p.turns % 2 ? ' scale(.75)' : ''}` }} />
                  : <span className="page-card__wait" aria-hidden>⏳</span>}
              </div>
              {p.src !== i && <small className="muted center">{t('organize.was', { n: p.src + 1 })}</small>}
              <div className="page-card__actions">
                <button className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('scan.moveUp')} title={t('scan.moveUp')}>⬆️</button>
                <button className="icon-btn" onClick={() => move(i, 1)} disabled={i === pages.length - 1} aria-label={t('scan.moveDown')} title={t('scan.moveDown')}>⬇️</button>
                <button className="icon-btn" onClick={() => turn(i)} aria-label={t('scan.rotate')} title={t('scan.rotate')}>↻</button>
                <button className="icon-btn" onClick={() => remove(i)} aria-label={t('scan.remove')} title={t('scan.remove')}>🗑️</button>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="panel controls">
        <RunButton busy={job.busy} label={`💾 ${t('organize.button')}`} onClick={go} disabled={!changed || pages.length === 0} />
        <Failed show={job.failed} />
      </div>
      {job.result && <PdfResult {...job.result} />}
    </>
  )
}

export default function OrganizePdf() {
  return <PdfTool>{(pdf) => <Organize key={pdf.file.name + pdf.file.size} pdf={pdf} />}</PdfTool>
}
