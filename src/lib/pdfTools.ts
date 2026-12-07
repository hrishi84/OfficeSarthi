/**
 * PDF page tools (merge, split, organise, compress), fully in the browser.
 * pdf-lib edits PDFs without touching their content; pdf.js draws pages (thumbnails, compress).
 * Both load only when a PDF tool needs them.
 */
import type { PDFDocument } from 'pdf-lib'
import type { PDFDocumentProxy } from 'pdfjs-dist'

export class PdfLockedError extends Error {}
export class PdfOpenError extends Error {}

export type OpenedPdf = { file: File; bytes: Uint8Array; doc: PDFDocument; pages: number }

const lib = () => import('pdf-lib')

/** Opens a PDF for editing. Throws PdfLockedError for password-protected files. */
export async function openPdf(file: File): Promise<OpenedPdf> {
  const { PDFDocument } = await lib()
  const bytes = new Uint8Array(await file.arrayBuffer())
  try {
    const doc = await PDFDocument.load(bytes, { updateMetadata: false })
    return { file, bytes, doc, pages: doc.getPageCount() }
  } catch (e) {
    if (/encrypted/i.test(String((e as Error)?.message))) throw new PdfLockedError()
    throw new PdfOpenError(String(e))
  }
}

async function save(doc: PDFDocument): Promise<Blob> {
  doc.setProducer('OfficeSarthi')
  const bytes = await doc.save({ useObjectStreams: true })
  return new Blob([bytes as BlobPart], { type: 'application/pdf' })
}

/** Copies the given pages (0-based) of one PDF into a new PDF. rotate: extra quarter turns per page. */
export async function pickPages(src: OpenedPdf, indexes: number[], rotate?: number[]): Promise<Blob> {
  const { PDFDocument, degrees } = await lib()
  const out = await PDFDocument.create()
  const copied = await out.copyPages(src.doc, indexes)
  copied.forEach((p, i) => {
    const turns = rotate?.[i] ?? 0
    if (turns % 4) p.setRotation(degrees((p.getRotation().angle + 90 * turns) % 360))
    out.addPage(p)
  })
  return save(out)
}

export async function mergePdfs(list: OpenedPdf[]): Promise<Blob> {
  const { PDFDocument } = await lib()
  const out = await PDFDocument.create()
  for (const src of list) {
    const copied = await out.copyPages(src.doc, src.doc.getPageIndices())
    copied.forEach((p) => out.addPage(p))
  }
  return save(out)
}

/**
 * Reads "1-3, 5, 8-" style page lists (1-based, as people count) into 0-based indexes.
 * Returns null if any part is not understood or out of range.
 */
export function parsePages(text: string, total: number): number[] | null {
  const parts = text.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d))).replace(/\s*[-–]\s*/g, '-').split(/[,;\s]+/).filter(Boolean)
  if (!parts.length) return null
  const out: number[] = []
  for (const part of parts) {
    const single = part.match(/^\d+$/)
    const range = part.match(/^(\d*)[-–](\d*)$/)
    let a: number, b: number
    if (single) a = b = Number(part)
    else if (range && (range[1] || range[2])) {
      a = range[1] ? Number(range[1]) : 1
      b = range[2] ? Number(range[2]) : total
    } else return null
    if (a < 1 || b > total || a > b) return null
    for (let i = a; i <= b; i++) out.push(i - 1)
  }
  return out
}

/** Short page list for file names: [0,1,2,4] → "1-3,5". */
export function describePages(indexes: number[]): string {
  const out: string[] = []
  for (let i = 0; i < indexes.length; i++) {
    const start = indexes[i]
    while (i + 1 < indexes.length && indexes[i + 1] === indexes[i] + 1) i++
    out.push(start === indexes[i] ? `${start + 1}` : `${start + 1}-${indexes[i] + 1}`)
  }
  return out.join(',')
}

export function baseName(name: string): string {
  return name.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '_') || 'document'
}

// ---------- pdf.js (drawing pages) ----------

let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null
async function pdfjs() {
  pdfjsPromise ??= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([m, w]) => {
    m.GlobalWorkerOptions.workerSrc = w.default
    return m
  })
  return pdfjsPromise
}

/** Opens a PDF for drawing. Gets its own copy of the bytes, because pdf.js takes ownership of them. */
export async function openForDrawing(bytes: Uint8Array): Promise<{ doc: PDFDocumentProxy; close: () => Promise<void> }> {
  const m = await pdfjs()
  const task = m.getDocument({ data: bytes.slice() })
  return { doc: await task.promise, close: () => task.destroy() }
}

/** Draws one page (1-based) so its longer side is about `size` pixels, or at `scale` if given. */
export async function drawPage(doc: PDFDocumentProxy, n: number, opts: { size?: number; scale?: number }): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(n)
  const base = page.getViewport({ scale: 1 })
  const scale = opts.scale ?? (opts.size ?? 200) / Math.max(base.width, base.height)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvas, canvasContext: ctx, viewport }).promise
  page.cleanup()
  return canvas
}

const toJpeg = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', q))

export async function thumbnail(doc: PDFDocumentProxy, n: number, size = 220): Promise<string> {
  const c = await drawPage(doc, n, { size })
  const url = URL.createObjectURL(await toJpeg(c, 0.8))
  c.width = c.height = 0
  return url
}

// ---------- Compress ----------

export type CompressResult = { blob: Blob; flattened: boolean; reached: boolean }

/** Steps from gentle to strong: resolution (dpi) and JPEG quality. */
const LEVELS = [
  { dpi: 150, q: 0.75 }, { dpi: 130, q: 0.65 }, { dpi: 110, q: 0.6 }, { dpi: 96, q: 0.5 },
  { dpi: 80, q: 0.45 }, { dpi: 72, q: 0.4 }, { dpi: 60, q: 0.35 }, { dpi: 50, q: 0.3 },
]

/**
 * Makes a PDF smaller than `maxBytes`.
 * First tries a lossless clean-up (text stays selectable). If that is not enough, each page is
 * redrawn as a photo at a lower resolution, stepping down until the file fits.
 */
export async function compressPdf(src: OpenedPdf, maxBytes: number, onProgress?: (done: number, total: number) => void): Promise<CompressResult> {
  const lossless = await save(src.doc)
  if (lossless.size <= maxBytes) return { blob: lossless, flattened: false, reached: true }

  const { PDFDocument } = await lib()
  const { doc: draw, close } = await openForDrawing(src.bytes)
  const total = draw.numPages
  const sizes: { w: number; h: number }[] = []
  for (let n = 1; n <= total; n++) {
    const vp = (await draw.getPage(n)).getViewport({ scale: 1 })
    sizes.push({ w: vp.width, h: vp.height })
  }

  const build = async (level: (typeof LEVELS)[number]) => {
    const out = await PDFDocument.create()
    for (let n = 1; n <= total; n++) {
      onProgress?.(n - 1, total)
      const c = await drawPage(draw, n, { scale: level.dpi / 72 })
      const jpg = await out.embedJpg(await (await toJpeg(c, level.q)).arrayBuffer())
      c.width = c.height = 0
      const { w, h } = sizes[n - 1]
      out.addPage([w, h]).drawImage(jpg, { x: 0, y: 0, width: w, height: h })
    }
    onProgress?.(total, total)
    return save(out)
  }

  let best: Blob = lossless.size < src.file.size ? lossless : src.file
  try {
    // Start at a level guessed from how far off we are, so big files don't redraw every step.
    const ratio = maxBytes / src.file.size
    let i = ratio > 0.6 ? 0 : ratio > 0.3 ? 2 : ratio > 0.15 ? 4 : 5
    for (; i < LEVELS.length; i++) {
      const blob = await build(LEVELS[i])
      if (blob.size < best.size) best = blob
      if (blob.size <= maxBytes) return { blob, flattened: true, reached: true }
    }
  } finally {
    await close()
  }
  return { blob: best, flattened: best !== lossless && best !== src.file, reached: false }
}
