import {
  Control,
  Field,
  Frame,
  Icon,
  Inline,
  Media,
  Section,
  Surface,
  Table,
  Tags,
  Text,
  TypeProvider,
  VirtualList,
  useViewport,
} from '../../src'
import { Stage } from '../Stage'
import { maxWidth, page } from './ui'
import './gallery.css'

const star = (
  <svg viewBox="0 0 12 12">
    <path d="M6 0l1.8 4.2L12 4.6 8.8 7.4l1 4.6L6 9.6 2.2 12l1-4.6L0 4.6l4.2-.4z" fill="currentColor" />
  </svg>
)

const tags = ['Typography', 'Layout', 'Baseline grids', 'Line breaking', 'Hyphenation', 'Justification']

const releases = Array.from({ length: 400 }, (_, i) => ({
  title: `Release ${400 - i}`,
  note: 'Line breaks, heights and scroll positions are all known before a single row is drawn. '.repeat((i % 3) + 1),
}))

// No hooks: the list calls this to work out each row's height.
const renderRelease = (release: (typeof releases)[number]) => (
  <Surface className="row">
    <Text variant="label">{release.title}</Text>
    <p className="muted">{release.note}</p>
  </Surface>
)

/** Every component of the library on one page. There is not one size in this file. */
function Gallery() {
  const viewport = useViewport()
  return (
    <TypeProvider system={page}>
      <Stage title="Components" note="Everything the library has, on one page that follows the width of the window.">
        {(grid) => (
        <Frame className="gallery-page" width={Math.min(maxWidth, viewport.width - 32)} grid={grid}>
          <Section>
            <h1>Components</h1>
            <p className="muted">
              Everything the library has, on one page. It is plain HTML and a few components, and there is not a
              single size in the code that draws it.
            </p>
          </Section>

          <Section>
            <hr />
            <h2>Text</h2>
            <p>
              <b>Bold is measured as bold</b> and <i>italic as italic</i>, so a line that runs longer in a heavier
              face still breaks in the right place. A <a href="#gallery">link in the middle of a sentence</a> wraps
              like any other words.
            </p>
            <Text variant="body" justify>
              Justified text chooses its breaks for the whole paragraph at once. A greedy breaker fills each line
              and moves on, so one long word can leave the line before it full of holes; here every set of breaks
              is weighed, and the one whose spaces stay closest to their natural width wins.
            </Text>
          </Section>

          <Section>
            <hr />
            <h2>Media and lists</h2>
            <Media as="div" ratio={16 / 9} className="picture" />
            <small className="muted">Sixteen by nine, rounded to the nearest grid step.</small>
            <ul>
              <li>Markers hang in a gutter, so every line starts at the same edge, however long the item runs.</li>
              <li>Items are spaced like paragraphs.</li>
            </ul>
            <ol>
              <li>Ordered lists work the same way.</li>
              <li>
                With <b>rich text</b> inside.
              </li>
            </ol>
          </Section>

          <Section>
            <hr />
            <h2>Icons and tags</h2>
            <Inline variant="label" className="accent">
              <Icon>{star}</Icon>
              Featured this week
            </Inline>
            <Tags kind="tag" className="tags">
              {tags}
            </Tags>
          </Section>

          <Section>
            <hr />
            <h2>Forms</h2>
            <p className="muted">A strong label, what you type, and quiet help underneath: three levels, set by the style sheet.</p>
            <Surface className="card">
              <Field kind="text" label="Name" defaultValue="Ada Lovelace" />
              <Field kind="text" label="Email" placeholder="ada@example.com" help="We only use it to sign you in." />
              <Control kind="button" label="Create account" className="button" />
            </Surface>
          </Section>

          <Section>
            <hr />
            <h2>Tables</h2>
            <Table
              className="table"
              variant="body"
              headVariant="caption"
              columns={[
                { title: 'Style', weight: 2 },
                { title: 'Cap height', align: 'end' },
                { title: 'Leading', align: 'end' },
              ]}
              rows={[
                ['Large title', '32', '44'],
                ['Title, which is long enough to wrap in its column', '16', '28'],
                ['Body', '12', '24'],
                ['Caption', '8', '16'],
              ]}
            />
          </Section>

          <Section>
            <hr />
            <h2>Long lists</h2>
            <p className="muted">Four hundred rows of different heights, and only the ones in view are in the page.</p>
            <VirtualList className="panel" items={releases} render={renderRelease} height={360} />
          </Section>
        </Frame>
        )}
      </Stage>
    </TypeProvider>
  )
}

export default Gallery
