import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { needsLanguageChoice } from './i18n'
import { useRoute } from './lib/router'
import { CATEGORIES, TOOLS, toolById } from './lib/tools'
import { Header, PrivacyBadge } from './components/Header'
import { DropZone } from './components/DropZone'
import { ToolCard } from './components/ToolCard'
import { ToolPage } from './components/ToolPage'
import { LanguagePicker } from './components/LanguagePicker'
import { UpdateToast } from './components/PwaPrompts'

function Home() {
  const { t } = useTranslation()
  return (
    <main className="page">
      <p className="tagline">{t('app.tagline')}</p>
      <DropZone />
      <PrivacyBadge />
      <h2 className="section-title">{t('home.allTools')}</h2>
      {CATEGORIES.map((cat) => (
        <section key={cat} className="category">
          <h3 className={`category__title category__title--${cat}`}>{t(`category.${cat}`)}</h3>
          <div className="tool-grid">
            {TOOLS.filter((tool) => tool.category === cat).map((tool) => <ToolCard key={tool.id} tool={tool} />)}
          </div>
        </section>
      ))}
    </main>
  )
}

export default function App() {
  const route = useRoute()
  const [chooseLang, setChooseLang] = useState(needsLanguageChoice)
  const toolMatch = route.match(/^\/tool\/([\w-]+)/)
  const toolId = toolMatch && toolById(toolMatch[1]) ? toolMatch[1] : null

  return (
    <>
      <Header />
      {toolId ? <ToolPage id={toolId} /> : <Home />}
      {!chooseLang && <UpdateToast />}
      {chooseLang && <LanguagePicker onDone={() => setChooseLang(false)} />}
    </>
  )
}
