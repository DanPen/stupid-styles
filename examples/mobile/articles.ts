import { useState } from 'react'

export type Article = {
  id: string
  topic: 'Type' | 'Layout'
  title: string
  excerpt: string
  source: string
  minutes: number
}

export const articles: Article[] = [
  {
    id: 'cap-height',
    topic: 'Type',
    title: 'Why cap height is the measurement that matters',
    excerpt:
      'A font’s size tells you very little about how big its letters look. Cap height is the number your eye actually reads, and it is the one to design with.',
    source: 'Studio Notes',
    minutes: 7,
  },
  {
    id: 'eight-and-four',
    topic: 'Layout',
    title: 'Eight points, four points, and when to break both',
    excerpt:
      'Spacing on eight keeps components in step. Text needs a finer rule, so baselines fall on four. Here is where each one earns its place.',
    source: 'The Measure',
    minutes: 5,
  },
  {
    id: 'line-length',
    topic: 'Type',
    title: 'Line length on a small screen',
    excerpt:
      'A phone gives you about forty characters across. That is short for prose, and it changes how much leading the text can carry.',
    source: 'Margins Weekly',
    minutes: 4,
  },
]

export const topics = ['All', 'Type', 'Layout'] as const
export type Topic = (typeof topics)[number]

/** The reading list, filtered by topic. */
export function useReadingList() {
  const [topic, setTopic] = useState<Topic>('All')
  const shown = articles.filter((article) => topic === 'All' || article.topic === topic)
  const minutes = shown.reduce((sum, article) => sum + article.minutes, 0)
  return { topic, setTopic, shown, minutes }
}
