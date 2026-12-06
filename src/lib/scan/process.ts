import { quadSize, rectToQuad, type Quad } from './geometry'

export type ScanFilter = 'color' | 'document' | 'bw'

/** Long side of a finished page, in pixels. ~200 dpi for A4: sharp enough to read, small enough for phones. */
export const PAGE_LONG_SIDE = 2200

/** Straightens the quad into a flat rectangle (inverse mapping with bilinear sampling). */
export function warp(src: CanvasImageSource, sw: number, sh: number, quad: Quad, maxLong = PAGE_LONG_SIDE): HTMLCanvasElement {
  const { w, h } = quadSize(quad, maxLong)
  // Read the source once, at a resolution no bigger than needed.
  const sc = Math.min(1, (Math.max(w, h) * 1.15) / Math.max(sw, sh))
  const rw = Math.round(sw * sc), rh = Math.round(sh * sc)
  const rc = document.createElement('canvas')
  rc.width = rw; rc.height = rh
  const rctx = rc.getContext('2d', { willReadFrequently: true })!
  rctx.drawImage(src, 0, 0, rw, rh)
  const s = rctx.getImageData(0, 0, rw, rh).data
  const q = quad.map((p) => ({ x: p.x * sc, y: p.y * sc })) as Quad
  const [a, b, c, d, e, f, g, hh] = rectToQuad(w, h, q)

  const out = document.createElement('canvas')
  out.width = w; out.height = h
  const octx = out.getContext('2d')!
  const img = octx.createImageData(w, h)
  const o = img.data
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const den = g * x + hh * y + 1
      let X = (a * x + b * y + c) / den
      let Y = (d * x + e * y + f) / den
      X = Math.min(rw - 1.001, Math.max(0, X)); Y = Math.min(rh - 1.001, Math.max(0, Y))
      const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0
      const i00 = (y0 * rw + x0) * 4, i10 = i00 + 4, i01 = i00 + rw * 4, i11 = i01 + 4
      const oi = (y * w + x) * 4
      for (let k = 0; k < 3; k++) {
        const top = s[i00 + k] + (s[i10 + k] - s[i00 + k]) * fx
        const bot = s[i01 + k] + (s[i11 + k] - s[i01 + k]) * fx
        o[oi + k] = top + (bot - top) * fy
      }
      o[oi + 3] = 255
    }
  }
  octx.putImageData(img, 0, 0)
  return out
}

/** Box-filtered luminance using an integral image: the page's "lighting" without the text. */
function backgroundLight(lum: Float32Array, w: number, h: number, r: number): Float32Array {
  const I = new Float64Array((w + 1) * (h + 1))
  for (let y = 0; y < h; y++) {
    let row = 0
    for (let x = 0; x < w; x++) {
      row += lum[y * w + x]
      I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row
    }
  }
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1)
      const sum = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]
      out[y * w + x] = sum / ((x1 - x0) * (y1 - y0))
    }
  }
  return out
}

/**
 * "document": evens out shadows and makes paper white while keeping colour (stamps, signatures).
 * "bw": crisp black text on white, like a photocopy.
 */
export function applyFilter(canvas: HTMLCanvasElement, filter: ScanFilter) {
  if (filter === 'color') return
  const w = canvas.width, h = canvas.height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const img = ctx.getImageData(0, 0, w, h)
  const p = img.data
  const lum = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * p[i * 4] + 0.587 * p[i * 4 + 1] + 0.114 * p[i * 4 + 2]
  const r = Math.max(8, Math.round(Math.max(w, h) / 40))

  if (filter === 'document') {
    // Divide by the local lighting so shadows and yellow light disappear.
    const bg = backgroundLight(lum, w, h, r)
    for (let i = 0; i < w * h; i++) {
      const L = Math.max(bg[i], 40)
      for (let k = 0; k < 3; k++) {
        let v = (p[i * 4 + k] / L) * 255
        // Gentle S-curve: whiten paper, deepen ink.
        v = v >= 235 ? 255 : v < 30 ? v * 0.6 : 255 * Math.pow(v / 255, 1.6)
        p[i * 4 + k] = Math.max(0, Math.min(255, v))
      }
    }
  } else {
    const bg = backgroundLight(lum, w, h, Math.round(r * 0.8))
    for (let i = 0; i < w * h; i++) {
      const v = lum[i] < bg[i] * 0.86 ? 0 : 255
      p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v
    }
  }
  ctx.putImageData(img, 0, 0)
}

export function rotate(canvas: HTMLCanvasElement, quarterTurns: number): HTMLCanvasElement {
  const t = ((quarterTurns % 4) + 4) % 4
  if (!t) return canvas
  const out = document.createElement('canvas')
  out.width = t % 2 ? canvas.height : canvas.width
  out.height = t % 2 ? canvas.width : canvas.height
  const ctx = out.getContext('2d')!
  ctx.translate(out.width / 2, out.height / 2)
  ctx.rotate((t * Math.PI) / 2)
  ctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2)
  return out
}
