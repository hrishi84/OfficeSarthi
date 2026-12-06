import { useTranslation } from 'react-i18next'
import { languages, markLanguageChosen } from '../i18n'
import { track } from '../lib/analytics'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  return (
    <label className="lang-switch">
      <span className="lang-switch__icon" aria-hidden>🌐</span>
      <span className="visually-hidden">{t('language.label')}</span>
      <select
        value={i18n.resolvedLanguage}
        onChange={(e) => {
          i18n.changeLanguage(e.target.value)
          markLanguageChosen()
          track('language', { lang: e.target.value })
        }}
      >
        {languages.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>
            {l.name}
          </option>
        ))}
      </select>
    </label>
  )
}
