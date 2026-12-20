import { Frame, TypeProvider, useGridToggle } from '../../src'
import { useReadingList } from './articles'
import { ArticleList, Header, Notes, TabBar, TopicFilter } from './components'
import { device, ui } from './ui'
import './mobile.css'

function MobileScreen() {
  const { topic, setTopic, shown, minutes } = useReadingList()
  const [grid, setGrid] = useGridToggle()

  return (
    <TypeProvider system={ui}>
      <div className="mobile-view">
        <div className="phone">
          <Frame className="screen" width={device.width} height={device.height} grid={grid} footer={<TabBar />}>
            <Header count={shown.length} minutes={minutes} />
            <TopicFilter value={topic} onChange={setTopic} />
            <ArticleList articles={shown} />
          </Frame>
        </div>
        <Notes grid={grid} onGridChange={setGrid} />
      </div>
    </TypeProvider>
  )
}

export default MobileScreen
