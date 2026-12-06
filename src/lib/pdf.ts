/** Builds a PDF from JPEG pages, fully in the browser. pdf-lib is loaded only when needed. */
export type PdfPage = { jpeg: Blob; width: number; height: number }
export type PageSize = 'a4' | 'fit'

const A4 = { w: 595.28, h: 841.89 } // points
const MARGIN = 18

export async function makePdf(pages: PdfPage[], size: PageSize, title = 'OfficeSarthi'): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib')
  const doc = await PDFDocument.create()
  doc.setTitle(title)
  doc.setProducer('OfficeSarthi')
  doc.setCreator('OfficeSarthi')
  for (const pg of pages) {
    const img = await doc.embedJpg(await pg.jpeg.arrayBuffer())
    if (size === 'fit') {
      // 150 dpi equivalent: keeps physical size sensible when printed.
      const w = (pg.width * 72) / 150, h = (pg.height * 72) / 150
      const page = doc.addPage([w, h])
      page.drawImage(img, { x: 0, y: 0, width: w, height: h })
    } else {
      const landscape = pg.width > pg.height
      const pw = landscape ? A4.h : A4.w, ph = landscape ? A4.w : A4.h
      const s = Math.min((pw - 2 * MARGIN) / pg.width, (ph - 2 * MARGIN) / pg.height)
      const w = pg.width * s, h = pg.height * s
      const page = doc.addPage([pw, ph])
      page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h })
    }
  }
  const bytes = await doc.save()
  return new Blob([bytes as BlobPart], { type: 'application/pdf' })
}

export function pdfName(prefix: string): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${prefix}-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.pdf`
}
