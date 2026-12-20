import { Control, Field, Frame, Section, Surface, Text, TypeProvider, VirtualList, useViewport } from '../../src'
import { Stage } from '../Stage'
import { chat, maxWidth, threadHeight } from './ui'
import './chat.css'

const people = ['Ada', 'Jun', 'Mirela', 'Okafor']
const lines = [
  'Is the heading on the grid?',
  'It is. Every line is, and I did not have to look.',
  'How tall is the list before it renders? I need the scrollbar to be right from the start, and I do not want to draw ten thousand rows to find out.',
  'You can ask. It is arithmetic: the width comes down, the line breaks follow, and the heights add up.',
  'Ship it.',
  'One thing: the long messages wrap differently on my phone. That is the point, I suppose. The width changed, so the breaks changed, so the heights changed, and nothing had to be measured to know it.',
  'Nice.',
]

const messages = Array.from({ length: 10000 }, (_, i) => ({
  author: people[(i * 7) % people.length],
  time: `${String(9 + (Math.floor(i / 60) % 9)).padStart(2, '0')}:${String(i % 60).padStart(2, '0')}`,
  text: lines[(i * 5 + Math.floor(i / 7)) % lines.length],
}))

// No hooks: the list calls this to work out each row's height.
const renderMessage = (message: (typeof messages)[number]) => (
  <Surface className="message">
    <Text variant="name">{message.author}</Text>
    <p>{message.text}</p>
    <small className="muted">{message.time}</small>
  </Surface>
)

/** Ten thousand messages of different lengths. The scrollbar is right before one of them is drawn. */
function Chat() {
  const viewport = useViewport()
  return (
    <TypeProvider system={chat}>
      <Stage
        title="Chat"
        note="Ten thousand messages of different lengths, with a handful in the page. Each one's height is worked out from its text and the width, so nothing jumps as you scroll."
      >
        {(grid) => (
          <Frame className="sheet-paint chat" width={Math.min(maxWidth, viewport.width - 32)} grid={grid}>
            <Section>
              <h1>#typography</h1>
              <small className="muted">10,000 messages</small>
            </Section>
            <Section>
              <VirtualList className="thread" items={messages} render={renderMessage} height={threadHeight} />
            </Section>
            <Section>
              <Field kind="message" label="Message" placeholder="Say something" />
              <Control kind="send" label="Send" className="send" />
            </Section>
          </Frame>
        )}
      </Stage>
    </TypeProvider>
  )
}

export default Chat
