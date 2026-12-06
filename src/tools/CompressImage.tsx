import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ImageTool } from '../components/image/ImageTool'
import { Result, type ImageResult } from '../components/image/Result'
import { fitToSize, outputName, type LoadedImage } from '../lib/image'
import { Choices, Failed, NumberField, RunButton, useJob } from './common'

const PRESETS = [20, 50, 100, 200, 500]

function Compress({ image }: { image: LoadedImage }) {
  const { t } = useTranslation()
  const [kb, setKb] = useState(100)
  const [custom, setCustom] = useState(false)
  const job = useJob<ImageResult>()
  // Some portals count 1 KB as 1000 bytes, so aim under that stricter limit.
  const max = kb * 1000
  const alreadySmall = image.file.size <= max

  const go = () => job.run(async () => {
    const r = await fitToSize(image.bitmap, max)
    return { ...r, name: outputName(image.file.name, `${kb}kb`, 'image/jpeg') }
  })

  return (
    <>
      <div className="panel controls">
        <Choices
          label={t('compress.target')}
          value={custom ? -1 : kb}
          options={[...PRESETS.map((v) => ({ value: v, label: `${v} KB` })), { value: -1, label: t('compress.other') }]}
          onChange={(v) => { job.clear(); if (v === -1) setCustom(true); else { setCustom(false); setKb(v) } }}
        />
        {custom && <NumberField label={t('compress.customLabel')} value={kb} onChange={(n) => { job.clear(); setKb(n) }} suffix="KB" />}
        {alreadySmall && <p className="alert alert--info">ℹ️ {t('compress.alreadySmall', { size: `${kb} KB` })}</p>}
        <RunButton busy={job.busy} label={t('compress.button')} onClick={go} disabled={!(kb > 0)} />
        <Failed show={job.failed} />
      </div>
      {job.result && <Result result={job.result} originalSize={image.file.size} />}
    </>
  )
}

export default function CompressImage() {
  return <ImageTool>{(img) => <Compress key={img.file.name + img.file.size} image={img} />}</ImageTool>
}
