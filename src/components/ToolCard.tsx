import { useTranslation } from 'react-i18next'
import type { Tool } from '../lib/tools'
import { navigate } from '../lib/router'
import { isV2 } from '../lib/ui'
import { Icon } from './Icon'

export function ToolCard({ tool }: { tool: Tool }) {
  const { t } = useTranslation()
  return (
    <a
      href={`#/tool/${tool.id}`}
      className={`tool-card tool-card--${tool.category}`}
      onClick={(e) => { e.preventDefault(); navigate(`/tool/${tool.id}`) }}
    >
      <span className="tool-card__icon" aria-hidden>{isV2 ? <Icon name={tool.id} size={24} /> : tool.icon}</span>
      <span className="tool-card__text">
        <span className="tool-card__title">{t(`tools.${tool.id}.title`)}</span>
        <span className="tool-card__desc">{t(`tools.${tool.id}.desc`)}</span>
      </span>
      {isV2 && <Icon name="chevron" size={18} strokeWidth={2} className="v2-chevron" />}
    </a>
  )
}
