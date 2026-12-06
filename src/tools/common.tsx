import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/** Runs an async job with a "Working…" state and a friendly error. */
export function useJob<T>() {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const run = async (job: () => Promise<T>) => {
    setBusy(true); setFailed(false); setResult(null)
    try { setResult(await job()) } catch (e) { console.error(e); setFailed(true) } finally { setBusy(false) }
  }
  return { busy, result, failed, run, clear: () => setResult(null) }
}

export function RunButton({ busy, label, onClick, disabled }: { busy: boolean; label: string; onClick: () => void; disabled?: boolean }) {
  const { t } = useTranslation()
  return (
    <button className="btn btn--primary btn--big btn--block" onClick={onClick} disabled={busy || disabled}>
      {busy ? `⏳ ${t('img.working')}` : label}
    </button>
  )
}

export function Failed({ show }: { show: boolean }) {
  const { t } = useTranslation()
  return show ? <p className="alert">⚠️ {t('img.failed')}</p> : null
}

/** Row of big, tappable choices. */
export function Choices<V extends string | number>({
  label, value, options, onChange,
}: { label: string; value: V; options: { value: V; label: string; hint?: string }[]; onChange: (v: V) => void }) {
  return (
    <fieldset className="choices">
      <legend>{label}</legend>
      <div className="choices__row">
        {options.map((o) => (
          <button
            type="button"
            key={String(o.value)}
            className={`chip ${o.value === value ? 'chip--on' : ''}`}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            <span>{o.label}</span>
            {o.hint && <small>{o.hint}</small>}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function NumberField({ label, value, onChange, suffix, min = 1 }: { label: string; value: number; onChange: (n: number) => void; suffix?: string; min?: number }) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="field__input">
        <input
          type="number"
          inputMode="numeric"
          min={min}
          value={Number.isFinite(value) && value > 0 ? value : ''}
          onChange={(e) => onChange(Math.round(Number(e.target.value)))}
        />
        {suffix && <span className="muted">{suffix}</span>}
      </span>
    </label>
  )
}
