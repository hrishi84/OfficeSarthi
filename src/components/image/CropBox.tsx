import { useEffect, useRef, useState } from 'react'
import type { Rect } from '../../lib/image'

type Corner = 'nw' | 'ne' | 'sw' | 'se'
const MIN = 24 // smallest crop, in source pixels

/** Largest centred rect with the given aspect (w/h) inside the image. */
export function centredRect(w: number, h: number, aspect?: number): Rect {
  if (!aspect) {
    const m = 0.05
    return { x: w * m, y: h * m, w: w * (1 - 2 * m), h: h * (1 - 2 * m) }
  }
  let cw = w * 0.9, ch = cw / aspect
  if (ch > h * 0.9) { ch = h * 0.9; cw = ch * aspect }
  return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch }
}

/**
 * Touch-friendly crop box over a photo. The rect is in the photo's own pixels.
 * Drag inside to move, drag a corner to resize. `aspect` locks the shape.
 */
export function CropBox({
  url, width, height, aspect, rect, onChange,
}: { url: string; width: number; height: number; aspect?: number; rect: Rect; onChange: (r: Rect) => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const drag = useRef<{ mode: 'move' | Corner; startX: number; startY: number; start: Rect } | null>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])

  const clamp = (r: Rect): Rect => {
    const w = Math.min(Math.max(r.w, MIN), width)
    const h = Math.min(Math.max(r.h, MIN), height)
    return { w, h, x: Math.min(Math.max(r.x, 0), width - w), y: Math.min(Math.max(r.y, 0), height - h) }
  }

  const onDown = (mode: 'move' | Corner) => (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    drag.current = { mode, startX: e.clientX, startY: e.clientY, start: rect }
  }

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.startX) / scale
    const dy = (e.clientY - d.startY) / scale
    const s = d.start
    if (d.mode === 'move') { onChange(clamp({ ...s, x: s.x + dx, y: s.y + dy })); return }

    // Resize from a corner; the opposite corner stays put.
    const left = d.mode.includes('w'), top = d.mode.includes('n')
    const ax = left ? s.x + s.w : s.x // anchor
    const ay = top ? s.y + s.h : s.y
    let w = Math.max(MIN, left ? s.w - dx : s.w + dx)
    let h = Math.max(MIN, top ? s.h - dy : s.h + dy)
    const maxW = left ? ax : width - ax
    const maxH = top ? ay : height - ay
    w = Math.min(w, maxW); h = Math.min(h, maxH)
    if (aspect) {
      if (w / h > aspect) w = h * aspect; else h = w / aspect
    }
    onChange({ x: left ? ax - w : ax, y: top ? ay - h : ay, w, h })
  }

  const onUp = () => { drag.current = null }

  const st = { left: rect.x * scale, top: rect.y * scale, width: rect.w * scale, height: rect.h * scale }
  return (
    <div className="crop" ref={wrap} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <img src={url} alt="" draggable={false} className="crop__img" />
      <div className="crop__box" style={st} onPointerDown={onDown('move')}>
        {(['nw', 'ne', 'sw', 'se'] as Corner[]).map((c) => (
          <span key={c} className={`crop__handle crop__handle--${c}`} onPointerDown={onDown(c)} />
        ))}
      </div>
    </div>
  )
}
