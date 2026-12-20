import { Columns, Frame, Section, Surface, Table, Text, TypeProvider, useViewport } from '../../src'
import { Stage } from '../Stage'
import { dashboard, maxWidth } from './ui'
import './dashboard.css'

const stats = [
  { label: 'Revenue', value: '$48,290', change: 'Up 12.4% on last month' },
  { label: 'Orders', value: '1,284', change: 'Up 3.1% on last month' },
  { label: 'Refunds', value: '17', change: 'Down from 26' },
  { label: 'Time to ship', value: '1.8 days', change: 'Same as last month' },
]

const orders = [
  ['Okafor & Daughters, the long-established bindery', 'Studio', '$1,240'],
  ['Halden Press', 'Team', '$480'],
  ['Mirela Antonescu', 'Solo', '$96'],
  ['Northlight Type Foundry', 'Studio', '$1,240'],
]

/** Cards in rows, a table and a list. Narrow the window and the rows stack, still on the grid. */
function Dashboard() {
  const viewport = useViewport()
  return (
    <TypeProvider system={dashboard}>
      <Stage
        title="Dashboard"
        note="Cards in a row are one height, because the tallest is known before any is drawn. Narrow the window and the columns stack by arithmetic, not by media query."
      >
        {(grid) => (
          <Frame className="sheet-paint dashboard" width={Math.min(maxWidth, viewport.width - 32)} grid={grid}>
            <Section>
              <h1>Overview</h1>
              <small className="muted">The last 30 days, across every plan.</small>
            </Section>

            <Section>
              <Columns>
                {stats.map((stat) => (
                  <Surface key={stat.label} className="tile">
                    <Text variant="overline" className="muted">
                      {stat.label}
                    </Text>
                    <Text variant="metric">{stat.value}</Text>
                    <small className="muted">{stat.change}</small>
                  </Surface>
                ))}
              </Columns>
            </Section>

            <Section>
              <Columns>
                <Surface className="tile">
                  <h2>Recent orders</h2>
                  <Table
                    className="orders"
                    variant="body"
                    headVariant="overline"
                    columns={[{ title: 'Customer', weight: 3, maxLines: 1 }, { title: 'Plan' }, { title: 'Amount', align: 'end' }]}
                    rows={orders}
                  />
                </Surface>
                <Surface className="tile" footer={<small className="muted">Updated a few minutes ago.</small>}>
                  <h2>This week</h2>
                  <ul>
                    <li>
                      <b>Studio</b> passed Team as the plan that earns the most.
                    </li>
                    <li>Refunds fell for the third month in a row.</li>
                    <li>Two orders are waiting on stock, and both customers have been told.</li>
                  </ul>
                </Surface>
              </Columns>
            </Section>
          </Frame>
        )}
      </Stage>
    </TypeProvider>
  )
}

export default Dashboard
