import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageTool } from '../components/image/ImageTool'
import { Result, type ImageResult } from '../components/image/Result'
import { encode, needsBackground, outputName, render, sameFormat, type LoadedImage } from '../lib/image'
import { Choices, Failed, NumberField, RunButton, useJob } from './common'

function Resize({ image }: { image: LoadedImage }) {
  const { t } = useTranslation()
  const [mode, setMode] = useState<'percent' | 'pixels'>('percent')
  const [percent, setPercent] = useState(50)
  const [w, setW] = useState(image.width)
  const [h, setH] = useState(image.height)
  const [keep, setKeep] = useState(true)
  const job = useJob<ImageResult>()
  const ratio = image.width / image.height

  const outW = mode === 'percent' ? Math.round((image.width * percent) / 100) : w
  const outH = mode === 'percent' ? Math.round((image.height * percent) / 100) : h
  const valid = outW > 0 && outH > 0 && outW <= 10000 && outH <= 10000

  const go = () => job.run(async () => {
    const type = sameFormat(image.file)
    const canvas = render(image.bitmap, outW, outH, { background: needsBackground(type) ? '#fff' : undefined })
    const blob = await encode(canvas, type, 0.92)
    return { blob, width: canvas.width, height: canvas.height, name: outputName(image.file.name, `${canvas.width}x${canvas.height}`, type) }
  })

  return (
    <>
      <div className="panel controls">
        <Choices
          label={t('resize.how')}
          value={mode}
          options={[{ value: 'percent', label: t('resize.byPercent') }, { value: 'pixels', label: t('resize.byPixels') }]}
          onChange={(v) => { job.clear(); setMode(v) }}
        />
        {mode === 'percent' ? (
          <Choices
            label={t('resize.newSize')}
            value={percent}
            options={[25, 50, 75].map((v) => ({ value: v, label: `${v}%`, hint: `${Math.round(image.width * v / 100)} × ${Math.round(image.height * v / 100)}` }))}
            onChange={(v) => { job.clear(); setPercent(v) }}
          />
        ) : (
          <>
            <div className="field-row">
              <NumberField label={t('resize.width')} value={w} suffix="px" onChange={(n) => { job.clear(); setW(n); if (keep) setH(Math.round(n / ratio)) }} />
              <NumberField label={t('resize.height')} value={h} suffix="px" onChange={(n) => { job.clear(); setH(n); if (keep) setW(Math.round(n * ratio)) }} />
            </div>
            <label className="check">
              <input type="checkbox" checked={keep} onChange={(e) => { setKeep(e.target.checked); if (e.target.checked) setH(Math.round(w / ratio)) }} />
              <span>{t('resize.keepShape')}</span>
            </label>
          </>
        )}
        <RunButton busy={job.busy} label={t('resize.button')} onClick={go} disabled={!valid} />
        <Failed show={job.failed} />
      </div>
      {job.result && <Result result={job.result} originalSize={image.file.size} />}
    </>
  )
}

export default function ResizeImage() {
  return <ImageTool>{(img) => <Resize key={img.file.name + img.file.size} image={img} />}</ImageTool>
}
