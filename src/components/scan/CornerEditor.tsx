import { useEffect, useRef, useState } from 'react'
import type { Quad } from '../../lib/scan/geometry'

/** Photo with four draggable corner dots. Works with finger or mouse. */
export function CornerEditor({ url, width, height, quad, onChange }: { url: string; width: number; height: number; quad: Quad; onChange: (q: Quad) => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const active = useRef<number | null>(null)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])

  const toImage = (e: React.PointerEvent) => {
    const r = wrap.current!.getBoundingClientRect()
    return {
      x: Math.min(width, Math.max(0, (e.clientX - r.left) / scale)),
      y: Math.min(height, Math.max(0, (e.clientY - r.top) / scale)),
    }
  }
  const down = (i: number) => (e: React.PointerEvent) => {
    e.preventDefault()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    active.current = i
  }
  const move = (e: React.PointerEvent) => {
    if (active.current === null) return
    const q = [...quad] as Quad
    q[active.current] = toImage(e)
    onChange(q)
  }
  const up = () => { active.current = null }

  const pts = quad.map((p) => `${p.x * scale},${p.y * scale}`).join(' ')
  return (
    <div className="corners" ref={wrap} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img src={url} alt="" draggable={false} />
      <svg className="corners__svg" width="100%" height="100%">
        <defs>
          <mask id="corners-mask">
            <rect width="100%" height="100%" fill="white" />
            <polygon points={pts} fill="black" />
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgb(0 0 0 / 45%)" mask="url(#corners-mask)" />
        <polygon points={pts} fill="none" stroke="#f2a900" strokeWidth="3" />
      </svg>
      {quad.map((p, i) => (
        <span
          key={i}
          className="corners__dot"
          style={{ left: p.x * scale, top: p.y * scale }}
          onPointerDown={down(i)}
        />
      ))}
    </div>
  )
}
