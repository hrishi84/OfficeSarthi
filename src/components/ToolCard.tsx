import { useTranslation } from 'react-i18next'
import type { Tool } from '../lib/tools'
import { navigate } from '../lib/router'

export function ToolCard({ tool }: { tool: Tool }) {
  const { t } = useTranslation()
  return (
    <a
      href={`#/tool/${tool.id}`}
      className={`tool-card tool-card--${tool.category}`}
      onClick={(e) => { e.preventDefault(); navigate(`/tool/${tool.id}`) }}
    >
      <span className="tool-card__icon" aria-hidden>{tool.icon}</span>
      <span className="tool-card__text">
        <span className="tool-card__title">{t(`tools.${tool.id}.title`)}</span>
        <span className="tool-card__desc">{t(`tools.${tool.id}.desc`)}</span>
      </span>
    </a>
  )
}
