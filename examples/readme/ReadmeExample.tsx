import { Control, Field, Frame, Section, Surface, Text, TypeProvider } from '../../src'
import { Stage } from '../Stage'
import { ui } from './ui'
import './readme.css'

/** The screen from step 3 of the README. */
function ReadmeExample() {
  return (
    <TypeProvider system={ui}>
      <Stage title="README example" note="The code from the README, running. There is not a size in it.">
        {(grid) => (
          <Frame className="readme-screen" width={390} grid={grid}>
            <Section>
              <h2>Sign in</h2>
              <p>
                Plain HTML works, with <b>bold</b>, <i>italic</i> and <a href="/help">links</a>.
              </p>
              <Surface className="card">
                <Field kind="text" label="Email" help="We only use it to sign you in." />
                <Control kind="button" label="Continue" />
              </Surface>
              <Text variant="caption" maxLines={2}>
                Clamped to two lines, with an ellipsis if it runs over.
              </Text>
            </Section>
          </Frame>
        )}
      </Stage>
    </TypeProvider>
  )
}

export default ReadmeExample
