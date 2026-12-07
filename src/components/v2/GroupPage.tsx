import { useTranslation } from 'react-i18next'
import type { Group } from '../../lib/groups'
import { toolById } from '../../lib/tools'
import { navigate } from '../../lib/router'
import { ToolCard } from '../ToolCard'
import { Icon } from '../Icon'

/** Second level of the task-first design: the few tools inside one task. */
export function GroupPage({ group }: { group: Group }) {
  const { t } = useTranslation()
  return (
    <main className="page">
      <button className="btn btn--ghost back" onClick={() => navigate('/')}><Icon name="back" size={18} strokeWidth={2} /> {t('tool.back')}</button>
      <h1 className="v2-title">{t(`v2.groups.${group.id}.title`)}</h1>
      <div className="tool-grid">
        {group.tools.map((id) => toolById(id)).filter(Boolean).map((tool) => <ToolCard key={tool!.id} tool={tool!} />)}
      </div>
    </main>
  )
}
