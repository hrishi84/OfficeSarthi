import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { track } from '../lib/analytics'

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void> }

/** Shows an "Install app" button where the browser supports it (Chrome, Edge, Android). */
export function InstallButton() {
  const { t } = useTranslation()
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null)
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BeforeInstallPromptEvent) }
    const onInstalled = () => { setEvt(null); track('install') }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  if (!evt) return null
  return (
    <button className="btn btn--primary btn--small" onClick={() => { evt.prompt(); setEvt(null) }}>
      ⬇️ {t('pwa.install')}
    </button>
  )
}

/** Toast for "works offline now" and "new version available". */
export function UpdateToast() {
  const { t } = useTranslation()
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  useEffect(() => {
    if (!offlineReady) return
    const id = setTimeout(() => setOfflineReady(false), 6000)
    return () => clearTimeout(id)
  }, [offlineReady, setOfflineReady])
  if (!offlineReady && !needRefresh) return null
  const close = () => { setOfflineReady(false); setNeedRefresh(false) }
  return (
    <div className="toast" role="status">
      <span>{needRefresh ? t('pwa.updateAvailable') : `✅ ${t('pwa.offlineReady')}`}</span>
      {needRefresh && (
        <button className="btn btn--primary btn--small" onClick={() => updateServiceWorker(true)}>
          {t('pwa.update')}
        </button>
      )}
      <button className="btn btn--ghost btn--small" onClick={close}>{t('pwa.close')}</button>
    </div>
  )
}
