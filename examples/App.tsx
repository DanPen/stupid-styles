import { useEffect, useState } from 'react'
import Chat from './chat/Chat'
import Dashboard from './dashboard/Dashboard'
import Gallery from './gallery/Gallery'
import MobileScreen from './mobile/MobileScreen'
import Pricing from './pricing/Pricing'
import PrintPage from './print/PrintPage'
import ReadmeExample from './readme/ReadmeExample'
import './register'
import './App.css'

const VIEWS = [
  { id: 'gallery', label: 'Components', view: Gallery },
  { id: 'mobile', label: 'Mobile', view: MobileScreen },
  { id: 'dashboard', label: 'Dashboard', view: Dashboard },
  { id: 'pricing', label: 'Pricing', view: Pricing },
  { id: 'chat', label: 'Chat', view: Chat },
  { id: 'print', label: 'Print', view: PrintPage },
  { id: 'readme', label: 'README', view: ReadmeExample },
]

function viewFromHash() {
  const id = window.location.hash.slice(1)
  return VIEWS.find((view) => view.id === id) ?? VIEWS[0]
}

function App() {
  const [current, setCurrent] = useState(viewFromHash)

  useEffect(() => {
    const onHashChange = () => setCurrent(viewFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const View = current.view
  return (
    <>
      <nav className="views screen-only">
        {VIEWS.map(({ id, label }) => (
          <a key={id} href={`#${id}`} aria-current={current.id === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <View />
    </>
  )
}

export default App
