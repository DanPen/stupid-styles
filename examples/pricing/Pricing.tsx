import { Columns, Control, Frame, Section, Surface, Text, TypeProvider, useViewport } from '../../src'
import { Stage } from '../Stage'
import { maxWidth, pricing } from './ui'
import './pricing.css'

const plans = [
  {
    name: 'Solo',
    price: '$0',
    terms: 'Free, for good.',
    pitch: 'For one person and the things they make at the weekend.',
    features: ['One project', 'Every component', 'Community help'],
  },
  {
    name: 'Team',
    price: '$24',
    terms: 'A month, for each person.',
    pitch: 'For a team that ships every week and wants every screen to look like one hand drew it.',
    features: ['Unlimited projects', 'Shared style sheets', 'Grid checks in your pipeline', 'Help within a day'],
    featured: true,
  },
  {
    name: 'Studio',
    price: '$96',
    terms: 'A month, for each person.',
    pitch: 'For agencies with many clients, each with a look of their own.',
    features: ['Everything in Team', 'A style sheet for each client', 'Someone to call'],
  },
]

/** Three plans of different lengths, in cards of one height, under a balanced headline. */
function Pricing() {
  const viewport = useViewport()
  return (
    <TypeProvider system={pricing}>
      <Stage
        title="Pricing page"
        note="A headline balanced across its lines, and three plans with different amounts of text in cards of one height, their buttons in a row. Narrow the window and they stack."
      >
        {(grid) => (
          <Frame className="sheet-paint" width={Math.min(maxWidth, viewport.width - 32)} grid={grid}>
            <Section>
              <Text variant="hero" as="h1" balance>
                Pay for people, not for pixels.
              </Text>
              <Text variant="lead" className="muted" balance>
                Every plan has every component. Choose by how many of you there are, and change your mind whenever
                you like.
              </Text>
            </Section>

            <Section>
              <Columns>
                {plans.map((plan) => (
                  <Surface
                    key={plan.name}
                    className={plan.featured ? 'plan featured' : 'plan'}
                    footer={<Control kind="choose" label={`Choose ${plan.name}`} className="choose" />}
                  >
                    <Text variant="plan">{plan.name}</Text>
                    <Text variant="price">{plan.price}</Text>
                    <small className="muted">{plan.terms}</small>
                    <p>{plan.pitch}</p>
                    <ul>
                      {plan.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                  </Surface>
                ))}
              </Columns>
            </Section>

            <Section>
              <hr />
              <small className="muted">Prices are in US dollars and exclude tax. This is a demo: nothing is for sale.</small>
            </Section>
          </Frame>
        )}
      </Stage>
    </TypeProvider>
  )
}

export default Pricing
