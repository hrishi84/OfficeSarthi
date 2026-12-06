import { useEffect, useState } from 'react'
import { loadImage, type LoadedImage } from '../../lib/image'

export type ImageState =
  | { status: 'empty' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; image: LoadedImage; url: string }

/** Decodes the chosen file and gives a preview URL. */
export function useImage(file: File | undefined): ImageState {
  const [state, setState] = useState<ImageState>({ status: 'empty' })
  useEffect(() => {
    if (!file) { setState({ status: 'empty' }); return }
    let cancelled = false
    let url = ''
    setState({ status: 'loading' })
    loadImage(file).then(
      (image) => {
        if (cancelled) { image.bitmap.close(); return }
        url = URL.createObjectURL(file)
        setState({ status: 'ready', image, url })
      },
      () => { if (!cancelled) setState({ status: 'error' }) },
    )
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [file])
  return state
}

export function useObjectUrl(blob: Blob | null | undefined): string | undefined {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) { setUrl(undefined); return }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}
