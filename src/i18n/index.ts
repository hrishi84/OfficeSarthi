import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'

/**
 * Every JSON file in ./locales is a language. To add one (e.g. Gujarati),
 * copy en.json to gu.json, translate the values and fill in "_meta".
 * Nothing else needs to change.
 */
type Meta = { name: string; englishName: string; order: number }
type Locale = { _meta: Meta } & Record<string, unknown>

const files = import.meta.glob<Locale>('./locales/*.json', { eager: true, import: 'default' })

export type Language = Meta & { code: string }

const resources: Record<string, { translation: Locale }> = {}
const languages: Language[] = []
for (const [path, data] of Object.entries(files)) {
  const code = path.match(/([\w-]+)\.json$/)![1]
  resources[code] = { translation: data }
  languages.push({ code, ...data._meta })
}
languages.sort((a, b) => a.order - b.order)

export { languages }
export const LANGUAGE_STORAGE_KEY = 'officesarthi.lang'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: languages.map((l) => l.code),
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
      caches: ['localStorage'],
    },
  })

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng
})
document.documentElement.lang = i18n.resolvedLanguage ?? 'en'

/** True until the user has picked a language once. */
export const needsLanguageChoice = () => !localStorage.getItem(LANGUAGE_STORAGE_KEY + '.chosen')
export const markLanguageChosen = () => localStorage.setItem(LANGUAGE_STORAGE_KEY + '.chosen', '1')

export default i18n
