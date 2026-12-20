import type { chat } from './chat/ui'
import type { dashboard } from './dashboard/ui'
import type { page } from './gallery/ui'
import type { ui as mobile } from './mobile/ui'
import type { pricing } from './pricing/ui'
import type { ui as readme } from './readme/ui'

// Checks `<Text variant>`, `<Control kind>` and `<Field kind>` against the style sheets.
// An app has one style sheet and registers that. This one has a sheet per example, so it
// registers them all, and a name is accepted if any of them has it.
declare module '../src/register' {
  interface Register {
    system: typeof mobile | typeof page | typeof readme | typeof dashboard | typeof pricing | typeof chat
  }
}
