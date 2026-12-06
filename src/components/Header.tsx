import { useTranslation } from 'react-i18next'
import { navigate } from '../lib/router'
import { LanguageSwitcher } from './LanguageSwitcher'
import { InstallButton } from './PwaPrompts'
import { analyticsEnabled } from '../lib/analytics'

export function Header() {
  const { t } = useTranslation()
  return (
    <header className="header">
      <a className="brand" href="#/" onClick={(e) => { e.preventDefault(); navigate('/') }}>
        <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={40} height={40} />
        <span className="brand__name">{t('app.name')}</span>
      </a>
      <div className="header__actions">
        <InstallButton />
        <LanguageSwitcher />
      </div>
    </header>
  )
}

export function PrivacyBadge() {
  const { t } = useTranslation()
  return (
    <div className="privacy">
      <span className="privacy__icon" aria-hidden>🔒</span>
      <div>
        <strong>{t('privacy.badge')}</strong>
        <p>{t('privacy.detail')}</p>
        {analyticsEnabled() && <p>{t('privacy.analytics')}</p>}
      </div>
    </div>
  )
}
