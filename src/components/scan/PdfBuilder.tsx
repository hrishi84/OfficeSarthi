import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFiles } from '../../lib/files'
import { fileKind, formatBytes } from '../../lib/tools'
import { makePdf, pdfName, type PageSize } from '../../lib/pdf'
import type { ScanFilter } from '../../lib/scan/process'
import { Choices, Failed, RunButton, useJob } from '../../tools/common'
import { useObjectUrl } from '../image/useImage'
import { CornerEditor } from './CornerEditor'
import { currentTool, track } from '../../lib/analytics'
import { closeDraft, editPage, finishDraft, openDraft, renderDraft, type Draft, type Page } from './pages'

type Mode = 'scan' | 'photos'

/**
 * Pages → PDF. "scan" finds the paper in each photo and cleans it up;
 * "photos" puts each photo on a page as it is (pages can still be cropped or cleaned).
 */
export function PdfBuilder({ mode }: { mode: Mode }) {
  const { t } = useTranslation()
  const { files, setFiles } = useFiles()
  const [pages, setPages] = useState<Page[]>([])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const defaultFilter: ScanFilter = mode === 'scan' ? 'document' : 'color'

  // Photos chosen on the home screen come straight in.
  const consumed = useRef(false)
  useEffect(() => {
    if (consumed.current) return
    consumed.current = true
    const imgs = files.filter((f) => fileKind(f) === 'image')
    if (imgs.length) { setFiles([]); addMany(imgs) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addMany = async (list: File[]) => {
    setBusy(true); setError(false)
    const added: Page[] = []
    for (const f of list) {
      try {
        added.push(await finishDraft(await openDraft(f, { detect: mode === 'scan', filter: defaultFilter })))
      } catch (e) { console.error(e); setError(true) }
    }
    setPages((p) => [...p, ...added])
    setBusy(false)
  }

  const fromCamera = async (f: File) => {
    setBusy(true); setError(false)
    try { setDraft(await openDraft(f, { detect: true, filter: defaultFilter })) }
    catch (e) { console.error(e); setError(true) }
    setBusy(false)
  }

  const saveDraft = async (d: Draft) => {
    setBusy(true)
    try {
      const page = await finishDraft(d)
      setPages((ps) => {
        const i = ps.findIndex((p) => p.id === page.id)
        if (i < 0) return [...ps, page]
        URL.revokeObjectURL(ps[i].thumb)
        const copy = [...ps]; copy[i] = page; return copy
      })
      setDraft(null)
    } catch (e) { console.error(e); setError(true) }
    setBusy(false)
  }

  const inputs = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) fromCamera(f) }} />
      <input ref={gallery} type="file" accept="image/*" multiple hidden
        onChange={(e) => { const l = [...(e.target.files ?? [])]; e.target.value = ''; if (l.length) addMany(l) }} />
    </>
  )

  if (draft) {
    return (
      <DraftEditor
        draft={draft}
        busy={busy}
        onChange={setDraft}
        onCancel={() => { closeDraft(draft); setDraft(null) }}
        onSave={() => saveDraft(draft)}
      />
    )
  }

  const addButtons = (big: boolean) => (
    <div className={`add-buttons ${big ? 'add-buttons--big' : ''}`}>
      {mode === 'scan' && (
        <button className="drop__button" onClick={() => camera.current?.click()} disabled={busy}>
          <span className="drop__icon" aria-hidden>📷</span>
          <span className="drop__title">{pages.length ? t('scan.addPage') : t('scan.takePhoto')}</span>
          {big && <span className="drop__hint">{t('scan.takePhotoHint')}</span>}
        </button>
      )}
      <button className={mode === 'scan' ? 'btn btn--ghost btn--big btn--block' : 'drop__button'} onClick={() => gallery.current?.click()} disabled={busy}>
        {mode === 'scan' ? <>🖼️ {t('scan.fromGallery')}</> : (
          <>
            <span className="drop__icon" aria-hidden>🖼️</span>
            <span className="drop__title">{pages.length ? t('scan.addPhotos') : t('scan.choosePhotos')}</span>
            {big && <span className="drop__hint">{t('scan.choosePhotosHint')}</span>}
          </>
        )}
      </button>
    </div>
  )

  return (
    <div className="image-tool">
      {inputs}
      {busy && <div className="panel center">⏳ {t('img.working')}</div>}
      {error && <p className="alert">⚠️ {t('img.loadError')}</p>}
      {pages.length === 0 ? addButtons(true) : (
        <>
          <PageList
            pages={pages}
            onChange={setPages}
            onEdit={async (p) => { setBusy(true); try { setDraft(await editPage(p)) } catch { setError(true) } setBusy(false) }}
          />
          {addButtons(false)}
          <MakePdf pages={pages} prefix={mode === 'scan' ? 'scan' : 'photos'} />
        </>
      )}
    </div>
  )
}

function PageList({ pages, onChange, onEdit }: { pages: Page[]; onChange: (p: Page[]) => void; onEdit: (p: Page) => void }) {
  const { t } = useTranslation()
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= pages.length) return
    const c = [...pages]; [c[i], c[j]] = [c[j], c[i]]; onChange(c)
  }
  const remove = (i: number) => { URL.revokeObjectURL(pages[i].thumb); onChange(pages.filter((_, k) => k !== i)) }
  return (
    <section className="panel">
      <h2 className="pages__title">{t('scan.pages', { count: pages.length })}</h2>
      <ol className="pages">
        {pages.map((p, i) => (
          <li key={p.id} className="page-card">
            <span className="page-card__num">{i + 1}</span>
            <img src={p.thumb} alt={t('scan.pageN', { n: i + 1 })} />
            <div className="page-card__actions">
              <button className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('scan.moveUp')} title={t('scan.moveUp')}>⬆️</button>
              <button className="icon-btn" onClick={() => move(i, 1)} disabled={i === pages.length - 1} aria-label={t('scan.moveDown')} title={t('scan.moveDown')}>⬇️</button>
              <button className="icon-btn" onClick={() => onEdit(p)} aria-label={t('scan.edit')} title={t('scan.edit')}>✏️</button>
              <button className="icon-btn" onClick={() => remove(i)} aria-label={t('scan.remove')} title={t('scan.remove')}>🗑️</button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function DraftEditor({ draft, busy, onChange, onCancel, onSave }: { draft: Draft; busy: boolean; onChange: (d: Draft) => void; onCancel: () => void; onSave: () => void }) {
  const { t } = useTranslation()
  const [step, setStep] = useState<'corners' | 'look'>('corners')
  const preview = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (step !== 'look' || !preview.current) return
    const c = renderDraft(draft, 1100)
    c.className = 'look__canvas'
    preview.current.replaceChildren(c)
  }, [step, draft])

  if (step === 'corners') {
    return (
      <div className="panel controls">
        <h2>{t('scan.cornersTitle')}</h2>
        <p className="muted">👆 {draft.found ? t('scan.cornersFound') : t('scan.cornersNotFound')}</p>
        <CornerEditor url={draft.url} width={draft.srcW} height={draft.srcH} quad={draft.quad} onChange={(quad) => onChange({ ...draft, quad })} />
        <div className="row-buttons">
          <button className="btn btn--ghost btn--big" onClick={onCancel}>{t('scan.cancel')}</button>
          <button className="btn btn--primary btn--big" onClick={() => setStep('look')}>{t('scan.next')} →</button>
        </div>
      </div>
    )
  }
  return (
    <div className="panel controls">
      <h2>{t('scan.lookTitle')}</h2>
      <div className="look" ref={preview} />
      <Choices
        label={t('scan.filter')}
        value={draft.filter}
        options={(['document', 'bw', 'color'] as ScanFilter[]).map((f) => ({ value: f, label: t(`scan.filters.${f}`), hint: t(`scan.filterHints.${f}`) }))}
        onChange={(filter) => onChange({ ...draft, filter })}
      />
      <button className="btn btn--ghost btn--big" onClick={() => onChange({ ...draft, turns: draft.turns + 1 })}>↻ {t('scan.rotate')}</button>
      <div className="row-buttons">
        <button className="btn btn--ghost btn--big" onClick={() => setStep('corners')}>← {t('scan.backToCorners')}</button>
        <RunButton busy={busy} label={`✓ ${t('scan.savePage')}`} onClick={onSave} />
      </div>
    </div>
  )
}

function MakePdf({ pages, prefix }: { pages: Page[]; prefix: string }) {
  const { t } = useTranslation()
  const [size, setSize] = useState<PageSize>('a4')
  const job = useJob<{ blob: Blob; name: string; pages: number }>()
  const sig = pages.map((p) => p.id + p.jpeg.size).join() + size
  const last = useRef(sig)
  useEffect(() => { if (last.current !== sig) { last.current = sig; job.clear() } })

  const go = () => job.run(async () => ({ blob: await makePdf(pages, size), name: pdfName(prefix), pages: pages.length }))
  return (
    <>
      <div className="panel controls">
        <Choices
          label={t('scan.pageSize')}
          value={size}
          options={[{ value: 'a4' as PageSize, label: 'A4', hint: t('scan.a4Hint') }, { value: 'fit' as PageSize, label: t('scan.fit'), hint: t('scan.fitHint') }]}
          onChange={setSize}
        />
        <RunButton busy={job.busy} label={`📄 ${t('scan.makePdf')}`} onClick={go} />
        <Failed show={job.failed} />
      </div>
      {job.result && <PdfResult {...job.result} />}
    </>
  )
}

function PdfResult({ blob, name, pages }: { blob: Blob; name: string; pages: number }) {
  const { t } = useTranslation()
  const url = useObjectUrl(blob)
  useEffect(() => { track('result', { tool: currentTool(), pages }) }, [blob, pages])
  const file = new File([blob], name, { type: 'application/pdf' })
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
  return (
    <section className="panel result" aria-live="polite">
      <h2 className="result__title">✅ {t('scan.pdfReady')}</h2>
      <dl className="result__stats">
        <div><dt>{t('scan.pagesLabel')}</dt><dd>{pages}</dd></div>
        <div><dt>{t('img.size')}</dt><dd>{formatBytes(blob.size)}</dd></div>
      </dl>
      <p className="muted break">📄 {name}</p>
      <div className="result__actions">
        <a className="btn btn--primary btn--big" href={url} download={name} onClick={() => track('save', { tool: currentTool() })}>⬇️ {t('scan.savePdf')}</a>
        {url && <a className="btn btn--ghost btn--big" href={url} target="_blank" rel="noreferrer">👁️ {t('scan.open')}</a>}
        {canShare && <button className="btn btn--ghost btn--big" onClick={() => { track('share', { tool: currentTool() }); navigator.share({ files: [file] }).catch(() => {}) }}>📤 {t('img.share')}</button>}
      </div>
    </section>
  )
}
