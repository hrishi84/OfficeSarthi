import { useTranslation } from 'react-i18next'
import { languages, markLanguageChosen } from '../i18n'
import { track } from '../lib/analytics'

/** Shown on the very first visit: big, obvious buttons, each label in its own script. */
export function LanguagePicker({ onDone }: { onDone: () => void }) {
  const { i18n } = useTranslation()
  return (
    <div className="lang-picker" role="dialog" aria-modal="true" aria-labelledby="lang-picker-title">
      <div className="lang-picker__card">
        <div className="lang-picker__logo" aria-hidden>
          <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={72} height={72} />
        </div>
        <h1 id="lang-picker-title" className="lang-picker__title">
          {languages.map((l) => (
            <span key={l.code} lang={l.code}>{i18n.getFixedT(l.code)('language.choose')}</span>
          ))}
        </h1>
        <div className="lang-picker__options">
          {languages.map((l) => (
            <button
              key={l.code}
              lang={l.code}
              className="lang-picker__option"
              onClick={() => {
                i18n.changeLanguage(l.code)
                markLanguageChosen()
                track('language', { lang: l.code })
                onDone()
              }}
            >
              <span className="lang-picker__native">{l.name}</span>
              {l.name !== l.englishName && <span className="lang-picker__english">{l.englishName}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
