import { Frame, TypeProvider } from '../../src'
import { Stage } from '../Stage'
import { useReadingList } from './articles'
import { ArticleList, Header, TabBar, TopicFilter } from './components'
import { device, ui } from './ui'
import './mobile.css'

function MobileScreen() {
  const { topic, setTopic, shown, minutes } = useReadingList()

  return (
    <TypeProvider system={ui}>
      <Stage
        title="Mobile screen"
        note="An app screen on a 4pt baseline grid: every capital and every baseline sits on a line, and all spacing is in multiples of it."
      >
        {(grid) => (
          <div className="phone">
            <Frame className="screen" width={device.width} height={device.height} grid={grid} footer={<TabBar />}>
              <Header count={shown.length} minutes={minutes} />
              <TopicFilter value={topic} onChange={setTopic} />
              <ArticleList articles={shown} />
            </Frame>
          </div>
        )}
      </Stage>
    </TypeProvider>
  )
}

export default MobileScreen
