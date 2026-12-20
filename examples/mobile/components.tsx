import { Columns, Control, Section, Split, Surface, Text } from '../../src'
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
      <Columns joined className="segmented" role="tablist">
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
    <Columns joined as="nav" className="tab-bar">
      {TABS.map(({ label, icon }, i) => (
        <Control key={label} kind="tab" label={label} icon={icon} aria-current={i === 0 ? 'page' : undefined} />
      ))}
    </Columns>
  )
}
