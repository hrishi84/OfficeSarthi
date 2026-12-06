export type Pt = { x: number; y: number }
/** Corners in order: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Pt, Pt, Pt, Pt]

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

export function insetQuad(w: number, h: number, m = 0.06): Quad {
  return [
    { x: w * m, y: h * m },
    { x: w * (1 - m), y: h * m },
    { x: w * (1 - m), y: h * (1 - m) },
    { x: w * m, y: h * (1 - m) },
  ]
}

export const scaleQuad = (q: Quad, s: number): Quad => q.map((p) => ({ x: p.x * s, y: p.y * s })) as Quad

/** Output size for a straightened page: the longer of each pair of opposite edges. */
export function quadSize(q: Quad, maxLong: number): { w: number; h: number } {
  let w = Math.max(dist(q[0], q[1]), dist(q[3], q[2]))
  let h = Math.max(dist(q[0], q[3]), dist(q[1], q[2]))
  const s = Math.min(1, maxLong / Math.max(w, h))
  w = Math.round(w * s); h = Math.round(h * s)
  return { w: Math.max(w, 16), h: Math.max(h, 16) }
}

/**
 * Homography mapping the unit rectangle (0..w, 0..h) onto quad q.
 * Returns the 8 coefficients [a..h] of x' = (ax+by+c)/(gx+hy+1), y' = (dx+ey+f)/(gx+hy+1).
 */
export function rectToQuad(w: number, h: number, q: Quad): number[] {
  const src = [[0, 0], [w, 0], [w, h], [0, h]]
  const A: number[][] = []
  const B: number[] = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i]
    const { x: X, y: Y } = q[i]
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); B.push(X)
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); B.push(Y)
  }
  return solve(A, B)
}

/** Gaussian elimination for the small 8×8 system above. */
function solve(A: number[][], B: number[]): number[] {
  const n = B.length
  const M = A.map((row, i) => [...row, B[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = M[r][c] / M[c][c]
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]
    }
  }
  return M.map((row, i) => row[n] / row[i])
}
