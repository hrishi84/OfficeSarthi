import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageTool } from '../components/image/ImageTool'
import { Result, type ImageResult } from '../components/image/Result'
import { encode, needsBackground, outputName, render, type LoadedImage, type OutFormat } from '../lib/image'
import { Choices, Failed, RunButton, useJob } from './common'

const FORMATS: { type: OutFormat; key: string; label: string }[] = [
  { type: 'image/jpeg', key: 'jpg', label: 'JPG' },
  { type: 'image/png', key: 'png', label: 'PNG' },
  { type: 'image/webp', key: 'webp', label: 'WebP' },
]

function Convert({ image }: { image: LoadedImage }) {
  const { t } = useTranslation()
  const [type, setType] = useState<OutFormat>(image.file.type === 'image/jpeg' ? 'image/png' : 'image/jpeg')
  const job = useJob<ImageResult>()

  const go = () => job.run(async () => {
    const canvas = render(image.bitmap, image.width, image.height, { background: needsBackground(type) ? '#fff' : undefined })
    const blob = await encode(canvas, type, 0.92)
    return { blob, width: canvas.width, height: canvas.height, name: outputName(image.file.name, 'converted', type) }
  })

  return (
    <>
      <div className="panel controls">
        <Choices
          label={t('convert.to')}
          value={type}
          options={FORMATS.map((f) => ({ value: f.type, label: f.label, hint: t(`convert.hints.${f.key}`) }))}
          onChange={(v) => { job.clear(); setType(v) }}
        />
        <RunButton busy={job.busy} label={t('convert.button', { format: FORMATS.find((f) => f.type === type)!.label })} onClick={go} />
        <Failed show={job.failed} />
      </div>
      {job.result && <Result result={job.result} originalSize={image.file.size} />}
    </>
  )
}

export default function ConvertImage() {
  return <ImageTool>{(img) => <Convert key={img.file.name + img.file.size} image={img} />}</ImageTool>
}
