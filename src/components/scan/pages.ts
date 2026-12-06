import { detectDocument } from '../../lib/scan/detect'
import { insetQuad, type Quad } from '../../lib/scan/geometry'
import { applyFilter, rotate, warp, type ScanFilter } from '../../lib/scan/process'
import { encode } from '../../lib/image'

export type Page = {
  id: string
  file: File
  quad: Quad
  srcW: number
  srcH: number
  filter: ScanFilter
  turns: number
  jpeg: Blob
  width: number
  height: number
  thumb: string
}

export type Draft = Omit<Page, 'id' | 'jpeg' | 'width' | 'height' | 'thumb'> & {
  id?: string
  bitmap: ImageBitmap
  url: string
  found: boolean
}

let seq = 0
const newId = () => `p${Date.now().toString(36)}${seq++}`

export async function openDraft(file: File, opts: { detect: boolean; filter: ScanFilter }): Promise<Draft> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const { width: w, height: h } = bitmap
  const det = opts.detect ? detectDocument(bitmap, w, h) : { quad: insetQuad(w, h, 0), found: false }
  return {
    file, bitmap, url: URL.createObjectURL(file), srcW: w, srcH: h,
    quad: det.quad, found: det.found, filter: opts.filter, turns: 0,
  }
}

/** Straighten + filter + rotate. `maxLong` is lower for quick previews. */
export function renderDraft(d: Pick<Draft, 'bitmap' | 'srcW' | 'srcH' | 'quad' | 'filter' | 'turns'>, maxLong?: number) {
  const flat = warp(d.bitmap, d.srcW, d.srcH, d.quad, maxLong)
  applyFilter(flat, d.filter)
  return rotate(flat, d.turns)
}

export async function finishDraft(d: Draft): Promise<Page> {
  const canvas = renderDraft(d)
  const jpeg = await encode(canvas, 'image/jpeg', d.filter === 'bw' ? 0.7 : 0.8)
  const t = document.createElement('canvas')
  const s = 240 / Math.max(canvas.width, canvas.height)
  t.width = Math.round(canvas.width * s); t.height = Math.round(canvas.height * s)
  t.getContext('2d')!.drawImage(canvas, 0, 0, t.width, t.height)
  const thumb = URL.createObjectURL(await encode(t, 'image/jpeg', 0.7))
  closeDraft(d)
  return {
    id: d.id ?? newId(), file: d.file, quad: d.quad, srcW: d.srcW, srcH: d.srcH, filter: d.filter, turns: d.turns,
    jpeg, width: canvas.width, height: canvas.height, thumb,
  }
}

export function closeDraft(d: Draft) {
  d.bitmap.close()
  URL.revokeObjectURL(d.url)
}

/** Re-open a saved page for editing (decodes the original photo again; we don't keep it in memory). */
export async function editPage(p: Page): Promise<Draft> {
  const bitmap = await createImageBitmap(p.file, { imageOrientation: 'from-image' })
  return { id: p.id, file: p.file, bitmap, url: URL.createObjectURL(p.file), srcW: p.srcW, srcH: p.srcH, quad: p.quad, filter: p.filter, turns: p.turns, found: true }
}
