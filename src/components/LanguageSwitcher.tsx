import { useTranslation } from 'react-i18next'
import { languages, markLanguageChosen } from '../i18n'
import { isV2 } from '../lib/ui'
import { Icon } from './Icon'

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  return (
    <label className="lang-switch">
      <span className="lang-switch__icon" aria-hidden>{isV2 ? <Icon name="globe" size={18} /> : '🌐'}</span>
      <span className="visually-hidden">{t('language.label')}</span>
      <select
        value={i18n.resolvedLanguage}
        onChange={(e) => {
          i18n.changeLanguage(e.target.value)
          markLanguageChosen()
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
