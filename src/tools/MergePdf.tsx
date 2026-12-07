import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFiles } from '../lib/files'
import { fileKind, formatBytes } from '../lib/tools'
import { pdfName } from '../lib/pdf'
import { mergePdfs, openPdf, PdfLockedError, type OpenedPdf } from '../lib/pdfTools'
import { PdfPicker } from '../components/pdf/PdfTool'
import { PdfResult } from '../components/pdf/PdfResult'
import { Failed, RunButton, useJob } from './common'

type Item = OpenedPdf & { id: number }
let nextId = 1

export default function MergePdf() {
  const { t } = useTranslation()
  const { files, setFiles } = useFiles()
  const [items, setItems] = useState<Item[]>([])
  const [busy, setBusy] = useState(false)
  const [problems, setProblems] = useState<{ name: string; locked: boolean }[]>([])
  const job = useJob<{ blob: Blob; name: string; pages: number }>()

  const add = async (list: File[]) => {
    setBusy(true); setProblems([]); job.clear()
    const added: Item[] = []
    const bad: { name: string; locked: boolean }[] = []
    for (const f of list) {
      if (fileKind(f) !== 'pdf') { bad.push({ name: f.name, locked: false }); continue }
      try { added.push({ ...(await openPdf(f)), id: nextId++ }) }
      catch (e) { bad.push({ name: f.name, locked: e instanceof PdfLockedError }) }
    }
    setItems((s) => [...s, ...added])
    setProblems(bad)
    setBusy(false)
  }

  // PDFs chosen on the home screen come straight in.
  const consumed = useRef(false)
  useEffect(() => {
    if (consumed.current) return
    consumed.current = true
    const pdfs = files.filter((f) => fileKind(f) === 'pdf')
    if (pdfs.length) { setFiles([]); add(pdfs) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= items.length) return
    const c = [...items]; [c[i], c[j]] = [c[j], c[i]]; setItems(c); job.clear()
  }
  const remove = (i: number) => { setItems(items.filter((_, k) => k !== i)); job.clear() }
  const total = items.reduce((s, x) => s + x.pages, 0)

  const go = () => job.run(async () => ({ blob: await mergePdfs(items), name: pdfName('merged'), pages: total }))

  return (
    <div className="image-tool">
      {busy && <div className="panel center">⏳ {t('pdf.loading')}</div>}
      {problems.map((p) => (
        <p key={p.name} className="alert break">{p.locked ? '🔒' : '⚠️'} <strong>{p.name}</strong>: {p.locked ? t('pdf.locked') : t('pdf.openError')}</p>
      ))}
      {items.length === 0 ? (
        <PdfPicker multiple onPick={add} />
      ) : (
        <>
          <section className="panel">
            <h2 className="pages__title">{t('merge.order')}</h2>
            <ol className="file-rows">
              {items.map((it, i) => (
                <li key={it.id} className="file-row">
                  <span className="page-card__num file-row__num">{i + 1}</span>
                  <div className="file-row__text">
                    <strong className="break">{it.file.name}</strong>
                    <span className="muted">{t('scan.pages', { count: it.pages })} · {formatBytes(it.file.size)}</span>
                  </div>
                  <div className="file-row__actions">
                    <button className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('scan.moveUp')} title={t('scan.moveUp')}>⬆️</button>
                    <button className="icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={t('scan.moveDown')} title={t('scan.moveDown')}>⬇️</button>
                    <button className="icon-btn" onClick={() => remove(i)} aria-label={t('merge.remove')} title={t('merge.remove')}>🗑️</button>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <PdfPicker multiple onPick={add} label={t('merge.addMore')} hint={null} />
          <div className="panel controls">
            {items.length < 2 && <p className="alert alert--info">ℹ️ {t('merge.needTwo')}</p>}
            <RunButton busy={job.busy} label={`📑 ${t('merge.button', { count: items.length })}`} onClick={go} disabled={items.length < 2} />
            <Failed show={job.failed} />
          </div>
          {job.result && <PdfResult {...job.result} />}
        </>
      )}
    </div>
  )
}
