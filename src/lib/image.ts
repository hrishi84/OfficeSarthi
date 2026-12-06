/** All photo work happens here, in the browser, using <canvas>. Nothing is uploaded. */

export type OutFormat = 'image/jpeg' | 'image/png' | 'image/webp'

export const FORMAT_EXT: Record<OutFormat, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export type LoadedImage = { bitmap: ImageBitmap; width: number; height: number; file: File }

export class ImageLoadError extends Error {}

/** Decodes a photo, honouring the phone's EXIF rotation. */
export async function loadImage(file: File): Promise<LoadedImage> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { bitmap, width: bitmap.width, height: bitmap.height, file }
  } catch {
    throw new ImageLoadError(file.name)
  }
}

export type Rect = { x: number; y: number; w: number; h: number }

/** Draws (optionally cropped) source into a canvas of the given size. */
export function render(
  src: ImageBitmap,
  outW: number,
  outH: number,
  opts: { crop?: Rect; background?: string } = {},
): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(outW))
  c.height = Math.max(1, Math.round(outH))
  const ctx = c.getContext('2d')!
  if (opts.background) {
    ctx.fillStyle = opts.background
    ctx.fillRect(0, 0, c.width, c.height)
  }
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const r = opts.crop ?? { x: 0, y: 0, w: src.width, h: src.height }
  ctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height)
  return c
}

export function encode(canvas: HTMLCanvasElement, type: OutFormat, quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), type, quality),
  )
}

/** JPEG and WebP cannot be transparent, so give them a white page like a scanner would. */
export const needsBackground = (type: OutFormat) => type !== 'image/png'

/**
 * Makes the smallest-loss image that fits under maxBytes.
 * First searches JPEG/WebP quality; if even low quality is too big, shrinks the pixels and tries again.
 */
export async function fitToSize(
  src: ImageBitmap,
  maxBytes: number,
  opts: { type?: OutFormat; crop?: Rect; width?: number; height?: number } = {},
): Promise<{ blob: Blob; width: number; height: number; quality: number }> {
  const type = opts.type === 'image/webp' ? 'image/webp' : 'image/jpeg'
  const crop = opts.crop ?? { x: 0, y: 0, w: src.width, h: src.height }
  let w = opts.width ?? crop.w
  let h = opts.height ?? crop.h
  const fixedSize = opts.width !== undefined && opts.height !== undefined

  for (let attempt = 0; attempt < 12; attempt++) {
    const canvas = render(src, w, h, { crop, background: '#ffffff' })
    let lo = 0.3, hi = 0.95
    let best: { blob: Blob; q: number } | null = null
    const top = await encode(canvas, type, hi)
    if (top.size <= maxBytes) best = { blob: top, q: hi }
    else {
      for (let i = 0; i < 7; i++) {
        const q = (lo + hi) / 2
        const b = await encode(canvas, type, q)
        if (b.size <= maxBytes) { best = { blob: b, q }; lo = q } else hi = q
      }
      if (!best) {
        const b = await encode(canvas, type, lo)
        if (b.size <= maxBytes) best = { blob: b, q: lo }
      }
    }
    if (best) return { blob: best.blob, width: canvas.width, height: canvas.height, quality: best.q }
    if (fixedSize && attempt === 0) {
      // Fixed pixel size requested (e.g. a form photo): try lower quality before shrinking.
      const b = await encode(canvas, type, 0.15)
      if (b.size <= maxBytes) return { blob: b, width: canvas.width, height: canvas.height, quality: 0.15 }
    }
    const shrink = Math.max(0.5, Math.min(0.9, Math.sqrt(maxBytes / top.size) * 1.1))
    w = Math.max(16, w * shrink)
    h = Math.max(16, h * shrink)
  }
  const canvas = render(src, w, h, { crop, background: '#ffffff' })
  const blob = await encode(canvas, type, 0.3)
  return { blob, width: canvas.width, height: canvas.height, quality: 0.3 }
}

export function outputName(original: string, suffix: string, type: OutFormat): string {
  const base = original.replace(/\.[^.]+$/, '') || 'photo'
  return `${base}-${suffix}.${FORMAT_EXT[type]}`
}

/** Signature on paper → white background and dark ink. Works in place on the canvas. */
export function cleanSignature(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const px = data.data
  let sum = 0
  for (let i = 0; i < px.length; i += 4) sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
  const paper = sum / (px.length / 4) // average brightness is mostly paper
  const cut = paper * 0.72
  for (let i = 0; i < px.length; i += 4) {
    const y = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]
    if (y >= cut) { px[i] = px[i + 1] = px[i + 2] = 255 }
    else {
      const k = Math.max(0, (y / cut) * 0.6) // darken ink, keep its colour (blue pens stay blue)
      px[i] *= k; px[i + 1] *= k; px[i + 2] *= k
    }
  }
  ctx.putImageData(data, 0, 0)
}

/** Output type that keeps the original format when the browser can write it. */
export function sameFormat(file: File): OutFormat {
  if (file.type === 'image/png' || file.type === 'image/webp') return file.type
  return 'image/jpeg'
}
