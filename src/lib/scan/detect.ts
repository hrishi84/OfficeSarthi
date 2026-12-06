import { insetQuad, type Quad } from './geometry'

/**
 * Finds a sheet of paper in a photo, without any big library.
 * Paper is usually the largest bright region: we threshold brightness (Otsu),
 * keep the largest connected bright blob, and take its four extreme corners.
 * Returns corners in the source image's pixels, or a slightly inset frame if nothing convincing is found.
 */
export function detectDocument(src: CanvasImageSource, width: number, height: number): { quad: Quad; found: boolean } {
  const scale = Math.min(1, 360 / Math.max(width, height))
  const w = Math.max(8, Math.round(width * scale))
  const h = Math.max(8, Math.round(height * scale))
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(src, 0, 0, w, h)
  const px = ctx.getImageData(0, 0, w, h).data

  // Grayscale + light blur.
  const g = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]
  const b = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += g[yy * w + xx]; n++ }
    }
    b[y * w + x] = s / n
  }

  // Otsu threshold.
  const hist = new Array(256).fill(0)
  for (const v of b) hist[v]++
  let sum = 0
  for (let i = 0; i < 256; i++) sum += i * hist[i]
  let sumB = 0, wB = 0, best = 0, thr = 128
  for (let t = 0; t < 256; t++) {
    wB += hist[t]; if (!wB) continue
    const wF = w * h - wB; if (!wF) break
    sumB += t * hist[t]
    const mB = sumB / wB, mF = (sum - sumB) / wF
    const between = wB * wF * (mB - mF) ** 2
    if (between > best) { best = between; thr = t }
  }

  // Largest bright connected component (4-neighbour flood fill).
  const label = new Int32Array(w * h)
  const stack = new Int32Array(w * h)
  let bestLabel = 0, bestSize = 0, next = 1
  for (let i = 0; i < w * h; i++) {
    if (label[i] || b[i] <= thr) continue
    let top = 0, size = 0
    stack[top++] = i; label[i] = next
    while (top) {
      const p = stack[--top]; size++
      const x = p % w, y = (p - x) / w
      const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]
      for (const q of nb) if (q >= 0 && !label[q] && b[q] > thr) { label[q] = next; stack[top++] = q }
    }
    if (size > bestSize) { bestSize = size; bestLabel = next }
    next++
  }

  const frac = bestSize / (w * h)
  if (frac < 0.08 || frac > 0.97) return { quad: insetQuad(width, height), found: false }

  // Extreme points: TL = min(x+y), BR = max(x+y), TR = max(x-y), BL = min(x-y).
  let tl = [0, 0], tr = [0, 0], br = [0, 0], bl = [0, 0]
  let mins = Infinity, maxs = -Infinity, maxd = -Infinity, mind = Infinity
  for (let i = 0; i < w * h; i++) {
    if (label[i] !== bestLabel) continue
    const x = i % w, y = (i - x) / w
    const s = x + y, d = x - y
    if (s < mins) { mins = s; tl = [x, y] }
    if (s > maxs) { maxs = s; br = [x, y] }
    if (d > maxd) { maxd = d; tr = [x, y] }
    if (d < mind) { mind = d; bl = [x, y] }
  }
  const k = 1 / scale
  const pts = [tl, tr, br, bl].map(([x, y]) => ({ x: (x + 0.5) * k, y: (y + 0.5) * k }))
  // Push corners out a little from the centre: the blur and threshold make the blob slightly smaller than the paper.
  const cx = pts.reduce((a, p) => a + p.x, 0) / 4, cy = pts.reduce((a, p) => a + p.y, 0) / 4
  const quad = pts.map((p) => ({
    x: Math.min(width, Math.max(0, cx + (p.x - cx) * 1.006)),
    y: Math.min(height, Math.max(0, cy + (p.y - cy) * 1.006)),
  })) as Quad

  // Reject degenerate shapes (e.g. a thin strip): require a reasonable area.
  const area = Math.abs(
    quad.reduce((a, p, i) => { const q = quad[(i + 1) % 4]; return a + p.x * q.y - q.x * p.y }, 0) / 2,
  )
  if (area < 0.08 * width * height) return { quad: insetQuad(width, height), found: false }
  return { quad, found: true }
}
