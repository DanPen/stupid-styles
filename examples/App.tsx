import { useEffect, useState } from 'react'
import Playground from './playground/Playground'
import Gallery from './gallery/Gallery'
import MobileScreen from './mobile/MobileScreen'
import PrintPage from './print/PrintPage'
import ReadmeExample from './readme/ReadmeExample'
import './App.css'

const VIEWS = [
  { id: 'print', label: 'Print page' },
  { id: 'mobile', label: 'Mobile screen' },
  { id: 'gallery', label: 'Components' },
  { id: 'readme', label: 'README example' },
  { id: 'playground', label: 'Playground' },
] as const

type ViewId = (typeof VIEWS)[number]['id']

function viewFromHash(): ViewId {
  const id = window.location.hash.slice(1)
  return VIEWS.find((view) => view.id === id)?.id ?? 'print'
}

function App() {
  const [view, setView] = useState<ViewId>(viewFromHash)

  useEffect(() => {
    const onHashChange = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <>
      <nav className="views screen-only">
        {VIEWS.map(({ id, label }) => (
          <a key={id} href={`#${id}`} aria-current={view === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      {view === 'print' && <PrintPage />}
      {view === 'mobile' && <MobileScreen />}
      {view === 'gallery' && <Gallery />}
      {view === 'readme' && <ReadmeExample />}
      {view === 'playground' && <Playground />}
    </>
  )
}

export default App
