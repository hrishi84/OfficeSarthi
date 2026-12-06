import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageTool } from '../components/image/ImageTool'
import { Result, type ImageResult } from '../components/image/Result'
import { CropBox, centredRect } from '../components/image/CropBox'
import { cleanSignature, encode, fitToSize, outputName, render, type LoadedImage, type Rect } from '../lib/image'
import { formatBytes } from '../lib/tools'
import { Choices, Failed, NumberField, RunButton, useJob } from './common'

/** Common Indian exam/job portal sizes. Users can change every number to match their form. */
const PRESETS = {
  photo: { w: 350, h: 450, minKb: 20, maxKb: 50 },
  signature: { w: 280, h: 120, minKb: 10, maxKb: 20 },
} as const
type Kind = keyof typeof PRESETS

function Form({ image, url }: { image: LoadedImage; url: string }) {
  const { t } = useTranslation()
  const [kind, setKind] = useState<Kind>('photo')
  const [spec, setSpec] = useState<{ w: number; h: number; minKb: number; maxKb: number }>({ ...PRESETS.photo })
  const [clean, setClean] = useState(false)
  const aspect = spec.w > 0 && spec.h > 0 ? spec.w / spec.h : 1
  const [rect, setRect] = useState<Rect>(() => centredRect(image.width, image.height, PRESETS.photo.w / PRESETS.photo.h))
  const job = useJob<ImageResult>()

  const update = (next: Partial<typeof spec>) => {
    job.clear()
    const s = { ...spec, ...next }
    setSpec(s)
    if ((next.w || next.h) && s.w > 0 && s.h > 0) setRect(centredRect(image.width, image.height, s.w / s.h))
  }

  const pickKind = (k: Kind) => {
    job.clear(); setKind(k); setSpec({ ...PRESETS[k] }); setClean(k === 'signature')
    setRect(centredRect(image.width, image.height, PRESETS[k].w / PRESETS[k].h))
  }

  const valid = spec.w > 0 && spec.h > 0 && spec.maxKb > 0 && (!spec.minKb || spec.minKb < spec.maxKb)

  // Max uses 1000-byte KB and min uses 1024-byte KB, so the file passes either way a portal counts.
  const go = () => job.run(async () => {
    const canvas = render(image.bitmap, spec.w, spec.h, { crop: rect, background: '#fff' })
    if (clean) cleanSignature(canvas)
    const src = await createImageBitmap(canvas)
    let r = await fitToSize(src, spec.maxKb * 1000, { width: spec.w, height: spec.h })
    let note: string | undefined
    if (spec.minKb && r.blob.size < spec.minKb * 1024) {
      // Some portals reject files that are too small: use the best quality we can.
      const best = await encode(canvas, 'image/jpeg', 1)
      if (best.size <= spec.maxKb * 1000) r = { ...r, blob: best, quality: 1 }
      if (r.blob.size < spec.minKb * 1024) note = t('form.belowMin', { min: formatBytes(spec.minKb * 1024) })
    }
    if (r.width !== spec.w || r.height !== spec.h) note = t('form.shrunk')
    src.close()
    return { ...r, note, name: outputName(image.file.name, kind, 'image/jpeg') }
  })

  return (
    <>
      <div className="panel controls">
        <Choices
          label={t('form.what')}
          value={kind}
          options={[{ value: 'photo' as Kind, label: `🧑 ${t('form.photo')}` }, { value: 'signature' as Kind, label: `✍️ ${t('form.signature')}` }]}
          onChange={pickKind}
        />
        <p className="alert alert--info">ℹ️ {t('form.check')}</p>
        <div className="field-row">
          <NumberField label={t('resize.width')} value={spec.w} suffix="px" onChange={(n) => update({ w: n })} />
          <NumberField label={t('resize.height')} value={spec.h} suffix="px" onChange={(n) => update({ h: n })} />
        </div>
        <div className="field-row">
          <NumberField label={t('form.minKb')} value={spec.minKb} suffix="KB" min={0} onChange={(n) => update({ minKb: n })} />
          <NumberField label={t('form.maxKb')} value={spec.maxKb} suffix="KB" onChange={(n) => update({ maxKb: n })} />
        </div>
        <p className="muted">👆 {t('crop.hint')}</p>
        <CropBox url={url} width={image.width} height={image.height} aspect={aspect} rect={rect} onChange={(r) => { job.clear(); setRect(r) }} />
        <label className="check">
          <input type="checkbox" checked={clean} onChange={(e) => { job.clear(); setClean(e.target.checked) }} />
          <span>{t('form.clean')}</span>
        </label>
        <RunButton busy={job.busy} label={t('form.button')} onClick={go} disabled={!valid} />
        <Failed show={job.failed} />
      </div>
      {job.result && <Result result={job.result} originalSize={image.file.size} />}
    </>
  )
}

export default function FormPhoto() {
  return <ImageTool>{(img, url) => <Form key={img.file.name + img.file.size} image={img} url={url} />}</ImageTool>
}
