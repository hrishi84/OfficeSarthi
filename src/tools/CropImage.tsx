import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageTool } from '../components/image/ImageTool'
import { Result, type ImageResult } from '../components/image/Result'
import { CropBox, centredRect } from '../components/image/CropBox'
import { encode, needsBackground, outputName, render, sameFormat, type LoadedImage, type Rect } from '../lib/image'
import { Choices, Failed, RunButton, useJob } from './common'

const SHAPES = { free: 0, square: 1, passport: 3.5 / 4.5, wide: 4 / 3, tall: 3 / 4 } as const
type Shape = keyof typeof SHAPES

function Crop({ image, url }: { image: LoadedImage; url: string }) {
  const { t } = useTranslation()
  const [shape, setShape] = useState<Shape>('free')
  const [rect, setRect] = useState<Rect>(() => centredRect(image.width, image.height))
  const job = useJob<ImageResult>()

  const go = () => job.run(async () => {
    const type = sameFormat(image.file)
    const crop = { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.w), h: Math.round(rect.h) }
    const canvas = render(image.bitmap, crop.w, crop.h, { crop, background: needsBackground(type) ? '#fff' : undefined })
    const blob = await encode(canvas, type, 0.92)
    return { blob, width: canvas.width, height: canvas.height, name: outputName(image.file.name, 'cropped', type) }
  })

  return (
    <>
      <div className="panel controls">
        <Choices
          label={t('crop.shape')}
          value={shape}
          options={(Object.keys(SHAPES) as Shape[]).map((s) => ({ value: s, label: t(`crop.shapes.${s}`) }))}
          onChange={(s) => { job.clear(); setShape(s); setRect(centredRect(image.width, image.height, SHAPES[s] || undefined)) }}
        />
        <p className="muted">👆 {t('crop.hint')}</p>
        <CropBox
          url={url}
          width={image.width}
          height={image.height}
          aspect={SHAPES[shape] || undefined}
          rect={rect}
          onChange={(r) => { job.clear(); setRect(r) }}
        />
        <p className="muted center">{Math.round(rect.w)} × {Math.round(rect.h)}</p>
        <RunButton busy={job.busy} label={t('crop.button')} onClick={go} />
        <Failed show={job.failed} />
      </div>
      {job.result && <Result result={job.result} originalSize={image.file.size} />}
    </>
  )
}

export default function CropImage() {
  return <ImageTool>{(img, url) => <Crop key={img.file.name + img.file.size} image={img} url={url} />}</ImageTool>
}
