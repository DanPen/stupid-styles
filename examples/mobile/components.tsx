import { Columns, Control, Section, Split, Surface, Text, useType } from '../../src'
import { topics } from './articles'
import type { Article, Topic } from './articles'

export function Header({ count, minutes }: { count: number; minutes: number }) {
  return (
    <Section as="header">
      <Text variant="largeTitle" as="h1">
        Reading list
      </Text>
      <Text variant="body" className="muted">
        {count} {count === 1 ? 'article' : 'articles'}, {minutes} minutes
      </Text>
    </Section>
  )
}

export function TopicFilter({ value, onChange }: { value: Topic; onChange: (topic: Topic) => void }) {
  return (
    <Section>
      <Columns className="segmented" role="tablist">
        {topics.map((topic) => (
          <Control
            key={topic}
            kind="segment"
            label={topic}
            role="tab"
            aria-selected={value === topic}
            onClick={() => onChange(topic)}
          />
        ))}
      </Columns>
    </Section>
  )
}

export function ArticleCard({ article }: { article: Article }) {
  return (
    <Surface as="article" className="card">
      <Text variant="caption" className="overline">
        {article.topic}
      </Text>
      <Text variant="title" as="h2" balance>
        {article.title}
      </Text>
      <Text variant="body" className="muted" maxLines={2}>
        {article.excerpt}
      </Text>
      <Split
        as="footer"
        variant="caption"
        className="muted"
        start={article.source}
        end={`${article.minutes} min read`}
      />
    </Surface>
  )
}

export function ArticleList({ articles }: { articles: Article[] }) {
  return (
    <Section>
      {articles.map((article) => (
        <ArticleCard key={article.id} article={article} />
      ))}
    </Section>
  )
}

const TABS = [
  {
    label: 'Library',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 4h14v17l-7-4-7 4z" />
      </svg>
    ),
  },
  {
    label: 'Search',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </svg>
    ),
  },
  {
    label: 'Profile',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8.5" r="4" />
        <path d="M4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5" />
      </svg>
    ),
  },
]

export function TabBar() {
  return (
    <Columns as="nav" className="tab-bar">
      {TABS.map(({ label, icon }, i) => (
        <Control key={label} kind="tab" label={label} icon={icon} aria-current={i === 0 ? 'page' : undefined} />
      ))}
    </Columns>
  )
}

export function Notes({ grid, onGridChange }: { grid: boolean; onGridChange: (shown: boolean) => void }) {
  const { system } = useType()
  return (
    <aside className="mobile-notes">
      <label className="grid-toggle">
        <input type="checkbox" checked={grid} onChange={(e) => onGridChange(e.target.checked)} />
        Show grid <kbd>G</kbd>
      </label>
      <p>
        A line every {system.grid}pt. Every baseline is marked in magenta and sits on one; so does the top of every
        capital, where the shading starts. No component on this screen is given a size: all spacing comes from the
        style sheet.
      </p>

      <h3>Type scale</h3>
      <table>
        <thead>
          <tr>
            <th>Style</th>
            <th>Cap height</th>
            <th>Font size</th>
            <th>Leading</th>
          </tr>
        </thead>
        <tbody>
          {Object.values(system.styles).map((style) => (
            <tr key={style.name}>
              <td>{style.name}</td>
              <td>{style.capHeight}</td>
              <td>{style.fontSize.toFixed(2)}</td>
              <td>{style.leading}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </aside>
  )
}
