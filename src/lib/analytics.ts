import { analyticsConfig } from '../analytics.config'

type Umami = {
  track: {
    (event: string, data?: Record<string, string | number>): void
    (fn: (props: Record<string, unknown>) => Record<string, unknown>): void
  }
}
declare global { interface Window { umami?: Umami } }

export const analyticsEnabled = () => Boolean(analyticsConfig.websiteId)

const queue: Array<(u: Umami) => void> = []
const run = (fn: (u: Umami) => void) => {
  if (!analyticsEnabled()) return
  if (window.umami) fn(window.umami)
  else queue.push(fn)
}

/** The screen name for counting, e.g. "/tool/scan". Hash routes are invisible to Umami otherwise. */
const screen = () => window.location.hash.replace(/^#/, '') || '/'

function pageview() {
  const url = screen()
  run((u) => u.track((props) => ({ ...props, url, title: url })))
}

/** Loads the counter script once. Does nothing when no website ID is set, or when the browser asks not to be tracked. */
export function initAnalytics() {
  if (!analyticsEnabled() || document.getElementById('umami-script')) return
  const s = document.createElement('script')
  s.id = 'umami-script'
  s.defer = true
  s.src = analyticsConfig.scriptUrl
  s.dataset.websiteId = analyticsConfig.websiteId
  s.dataset.autoTrack = 'false' // we send screen views ourselves (hash routes)
  s.dataset.doNotTrack = 'true'
  s.onload = () => { while (queue.length && window.umami) queue.shift()!(window.umami) }
  document.head.appendChild(s)
  pageview()
  window.addEventListener('hashchange', pageview)
}

/** Count an action. Only tool ids, languages and counts: never file names or contents. */
export function track(event: string, data?: Record<string, string | number>) {
  run((u) => u.track(event, data))
}

export const currentTool = () => screen().match(/^\/tool\/([\w-]+)/)?.[1] ?? 'home'
