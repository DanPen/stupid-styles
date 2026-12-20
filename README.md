# stupid-styles

**Styles so simple they're stupid. You literally cannot get them wrong.**

# CSS HAD 30 YEARS. WE'RE DONE WAITING. 🔥

**Write HTML. Get layout so sharp it looks typeset. EVERY. SINGLE. TIME.**

You know the feeling. The AI builds your whole app in nine seconds and it
looks... *fine*. The card is 3px taller than the one next to it. The heading
floats a little high. The gap is 14px here, 18px there, and 15.5px in a place
nobody can explain.

That's not the model being dumb. **That's CSS being CSS.**

So we took the numbers away. ALL of them.

```tsx
<Frame width={390}>
  <Section>
    <h2>Sign in</h2>
    <p>Plain HTML works, with <b>bold</b>, <i>italic</i> and <a href="/help">links</a>.</p>
    <Surface>
      <Field kind="text" label="Email" help="We only use it to sign you in." />
      <Control kind="button" label="Continue" />
    </Surface>
  </Section>
</Frame>
```

Count the margins. Count the paddings. Count the line heights.

**ZERO.** There is nowhere to even PUT one.

And every line of that text lands on a 4px baseline grid. Not "pretty close".
Not "looks good to me". **ON. THE. GRID.** Checked in a real browser, to a
fiftieth of a pixel, by a test that goes red if one letter steps out of line.

## CSS: THE CHARGES 🧾

**💀 CSS doesn't know where your text is.**
Every line of text drags invisible padding around above and below it, and
every font drags a different amount. "16px of space" has NEVER been 16px.
⚡ **Here, space is measured from the actual letters.** Top of the capitals
to the baseline. 16px is 16px. Finally.

**💀 CSS can't tell you how tall something is until it has already drawn it.**
So your app renders, measures, panics, and renders again. Lists jump. Layouts
shift. Everyone pretends this is normal.
⚡ **Here, height is ARITHMETIC.** Line breaks and heights are worked out
before a single thing renders. A list of 400 rows, all different heights,
knows its full height on frame one, with a handful of rows in the page.

**💀 CSS lets every element make up its own spacing.**
Margin here. Padding there. A `gap` somewhere. Vibes everywhere.
⚡ **Here, components take NO sizes.** Every size lives in ONE style sheet, in
whole steps of the grid. Try a half step and it throws. The grid is not a
suggestion.

**💀 CSS breaks lines like it's 1995.**
Fill a line, move on, never look back, leave the paragraph full of holes.
⚡ **Here, justified text looks at the WHOLE paragraph** and picks the best
set of breaks, the way TeX taught the world to. On the web. In React.

**💀 CSS fails silently.**
The wrong thing renders, looks plausible, and ships to production.
⚡ **Here, the wrong thing THROWS**, and the error tells you exactly what to
write instead.

## BUILT FOR THE AGENTS 🤖

Here's the thing about AI and CSS: the model has to guess hundreds of numbers
and get every one right. It never will. Nobody ever has.

So don't make it guess.

- **Nothing to get wrong.** No margins, no padding, no line heights. The agent
  writes content. The layout is already perfect.
- **Errors that teach.** Drop a raw `<div>` where its size is unknown and the
  error says what to do. The agent reads it, fixes it, moves on. One loop.
- **A test that PROVES it.** `await expectOnGrid(page)`. One line. If a single
  baseline, edge or stray word has escaped the grid, it fails and names the
  culprit. Your agent checks its own work instead of hoping.

This is the deal: **AI writes the UI, and it comes out looking like a
typesetter spent a week on it.** Every screen. Every time. No design review
of the spacing, because there is no spacing to review.

The web is about to get a lot more beautiful. 🚀

## SEE IT. RIGHT NOW.

```
npm install
npm run dev
```

Seven demos. Hit **G** in any of them and watch every baseline light up on
the grid:

- 🧩 **Components**: the whole library on one page, zero sizes in the code.
- 📱 **Mobile**: an app screen on a 4pt grid, tight as a drum.
- 📊 **Dashboard**: stat cards, a table and a list. Squeeze the window and the
  columns stack by arithmetic. No media queries.
- 💸 **Pricing**: a balanced headline over three plans in cards of one height.
- 💬 **Chat**: TEN THOUSAND messages, a handful in the page, and a scrollbar
  that's right from frame one.
- 📰 **Print**: an A4 page, two justified columns, a drop cap. Hit `Ctrl+P`.
  Yes, a web page. Yes, really.
- ✍️ **README**: the code above, live.

## HOW?!

Two brilliant libraries do the heavy lifting.
[Capsize](https://seek-oss.github.io/capsize/) knows exactly where the
capitals and the baseline sit in a font.
[Pretext](https://github.com/chenglou/pretext) breaks text into lines without
ever touching the DOM.

We wired them into a layout system. `Frame` states a width. Every container
narrows it and hands it down. `Text` breaks its lines at whatever width
arrives. Heights add up from there. **Nothing is ever measured on screen.**
It's just maths, and maths doesn't drift.

**Straight talk:** this is day one. One font per style sheet, React 19 only,
verified in Chromium so far, installs from GitHub until it lands on npm. We're just getting started. 🔥

## Using it

```
npm install github:DanPen/stupid-styles
npm install @capsizecss/metrics
```

It needs React 19. It is not on npm yet, so it installs from GitHub for now.

### 1. Load a font

Text is measured in the real font, so the font must be one you load yourself,
and you need its metrics. Both come from packages:

```ts
import '@fontsource-variable/inter' // declares the font face
import '@fontsource-variable/inter/wght-italic.css' // and its italic, if you use <i> or <em>
import interMetrics from '@capsizecss/metrics/inter' // its metrics
```

### 2. Write the style sheet

Every size in your app goes here, once. Vertical sizes are in grid steps, and
a size that is not a whole step is an error.

```ts
// ui.ts
import { defineStyles } from 'stupid-styles'

export const ui = defineStyles({
  prefix: 'ui', // class name prefix
  fontFamily: 'Inter Variable',
  fontMetrics: interMetrics,
  grid: 4, // one step = 4px

  // Text styles. capHeight, leading and spaceBefore are in steps.
  styles: {
    title: { capHeight: 4, leading: 7, weight: 650, spaceBefore: 3 },
    body: { capHeight: 3, leading: 6, spaceBefore: 4 },
    label: { capHeight: 3, leading: 6, weight: 550 },
    caption: { capHeight: 2, leading: 4, weight: 550, spaceBefore: 5 },
  },

  // Page geometry, in steps (`columns` is a count, for the grid overlay).
  layout: {
    top: 6, margin: 4, sectionGap: 6, inset: 4, gap: 4,
    indent: 5, inlineGap: 2, rowPadding: 3, columns: 4, gutter: 4,
  },

  // Optional: buttons, inputs, plain HTML tags, hyphenation.
  controls: { button: { height: 11, text: 'label', paddingX: 5 } },
  fields: { text: { height: 11, text: 'body', label: 'caption', labelGap: 2, paddingX: 3 } },
  elements: { h2: 'title', p: 'body', li: 'body', small: 'caption' },
})

// Makes TypeScript check `variant` and `kind` against the names above.
declare module 'stupid-styles' {
  interface Register {
    system: typeof ui
  }
}
```

`spaceBefore` is the space above a style when something comes before it. Left
out, blocks stack like lines of one paragraph. A style can take `fontSize` in
px instead of `capHeight`; then its baselines are on the grid but the tops of
its capitals may not be.

### 3. Build screens

Wrap the app in `TypeProvider`, start each screen with a `Frame` of known
width, and put content in `Section`s. There are no sizes to pass.

```tsx
import { Control, Field, Frame, Section, Surface, Text, TypeProvider } from 'stupid-styles'
import { ui } from './ui'

export function Screen() {
  return (
    <TypeProvider system={ui}>
      <Frame width={390}>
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
    </TypeProvider>
  )
}
```

This example runs as the "README example" tab of the examples app
(`examples/readme/`).

For a screen that fills the window, use `<Frame width={useViewport().width}>`.

### 4. Paint with CSS

`className` is for colour, radius, shadow and the like. The library's layout
declarations are `!important`, so your CSS cannot move anything. Components do
not take `style`. Draw borders with `box-shadow`: a real border would add height.

## Components

| Component | What it is | Props besides content |
| --- | --- | --- |
| `Frame` | The root of a screen | `width`, `height`, `footer`, `grid` |
| `Section` | A band between the page margins | |
| `Surface` | A padded container, such as a card | `footer` |
| `Columns` | Children side by side, a gutter apart; they stack when too narrow | `joined` |
| `Text` | A block of text | `variant`, `as`, `maxLines`, `balance`, `justify` |
| `List` | A list with hanging markers | `variant`, `ordered` |
| `Inline` | Strings and `Icon`s on one baseline, wrapping | `variant` |
| `Icon` | An svg as tall as the capitals, inside `Inline` | |
| `Tags` | A set of tags, evenly spaced, wrapping onto rows | `kind` |
| `Split` | One line with text at each end | `variant`, `start`, `end` |
| `Media` | An image or box of known shape | `ratio`, `as` |
| `Divider` | A rule that takes no height | |
| `Control` | A button, tab or segment | `kind`, `label`, `icon` |
| `Field` | A labelled text input | `kind`, `label`, `help` |
| `Table` | Rows of text in columns | `variant`, `headVariant`, `columns`, `rows` |
| `VirtualList` | A long list that renders only what is in view | `items`, `render`, `height` |

Text never ends on a stranded word if it can help it: when the last line of a
block would be a word or two, the lines above give one up. There is nothing to
turn on, and the block's height does not change.

On `Text`: `balance` evens out line lengths (good for headings), `justify`
sets flush on both sides with breaks chosen for the whole paragraph, and
`maxLines` clamps. Give the style sheet a `hyphenate` function for justified
text, e.g. `(text) => hyphen.hyphenateSync(text)` with
`import hyphen from 'hyphen/en'`.

## Rules

- **Plain HTML.** Inside `Frame`, `Section` and `Surface` you can write the
  tags mapped in `elements`, plus `<ul>`, `<ol>`, `<hr>` and `<img>` with
  `width` and `height` attributes. Any other raw element throws, because its
  size would be unknown. Wrap it in a component, or map the tag.
- **Text holds text.** Inside text only `b`, `strong`, `i`, `em`, `cite`, `a`,
  `span`, `mark`, `u`, `s`, `abbr` and `time` are allowed.
- **One font per style sheet.** For a second typeface, define a second system
  with its own `prefix`.
- **Rows for `VirtualList` are plain functions.** `render`, and any component
  of yours it uses, is called to work out heights, so it cannot use hooks.

## Layout without flex and grid

Inside a `<Frame>` you do not write `display: flex` or `display: grid`, and
the library locks those declarations on its elements so that outside CSS
can't either. Free-form flex and grid are how content leaves the baseline grid.
Instead there is a fixed set of arrangements, each of which knows its widths
and heights before it renders:

| You want | Use |
| --- | --- |
| Things stacked, top to bottom | `Frame`, `Section`, `Surface` |
| Equal columns that stack when narrow | `Columns` |
| Touching columns: a segmented control, a tab bar | `Columns joined` |
| Text at both ends of one line | `Split` |
| Small things in a wrapping row | `Inline` (strings and icons), `Tags` |
| Rows and columns of data | `Table` |
| Something pinned to the bottom | `footer` on `Frame` or `Surface` |

Not supported yet. If a design needs one of these, it needs a new component
in the library, not a flex or grid rule in your CSS:

- Unequal columns, such as a sidebar beside a main area.
- A grid of cards that wraps onto several rows, or a card that spans columns.
- A row of arbitrary components: two buttons side by side, an avatar beside text.
- Centring or right-aligning anything but the text of a table column.
- A line with content at both ends that is not plain text, such as a title and a button.
- On buttons: an icon beside the label, icon-only buttons, links that look
  like buttons, a full-width button with side padding, and labels longer than one line.

## Checking the grid

`<Frame grid>` draws the baseline grid and column guides, and marks the
baseline of every line. `useGridToggle()` gives you that switch wired to the G
key and to `?grid` in the URL:

```tsx
const [grid] = useGridToggle()
return <Frame width={390} grid={grid}>…</Frame>
```

To know a height before rendering, once the fonts have loaded:

```ts
const { system, ready } = useType()
const { height } = measureNode(<Surface>…</Surface>, { system, width: 358 })
```

## Testing that a page is on the grid

The library ships its own check, for your end-to-end tests. It runs in a real
browser and fails if anything left the grid:

```ts
import { test } from '@playwright/test'
import { expectOnGrid } from 'stupid-styles/testing'

test('checkout is on the grid', async ({ page }) => {
  await page.goto('/checkout')
  await expectOnGrid(page)
})
```

For every `<Frame>` on the page it checks that the baseline of every line is on
the grid, that the top and height of every text block and layout box are on the
grid, that no line runs past the edge of its block, and that no text sits
outside a text block. A failure names each element, where it is and how far off:

```
The page is off the grid.
FAIL div.ui--frame: 6 lines and 12 boxes on a 4px grid, 2 off
     top      top at 143px, -1px off the grid  <button.ui--control>  "Continue"
     baseline baseline at 97px, 1px off the grid  <span.ui--line>  "We only use it to sign you in."
```

It needs nothing but a `page` with `evaluate`, so it works with Puppeteer too.
`checkGrid(page)` returns the report instead of throwing. Check the page in each
state and at each width you care about: after a click, in a narrow window.

To check a running page from the command line, without writing a test, clone
this repo and run:

```
node tools/check-grid.mjs http://localhost:5173/checkout
```

## For AI agents

`AGENTS.md` has the rules for working on this repo, and `CLAUDE.md` points to
it. If your agent builds screens with the library, give it these rules:

```
- Build screens from the library's components and plain HTML tags only.
- Never write margin, padding, gap, height or line-height, in CSS or in props.
  Every size goes in the style sheet (defineStyles), in whole grid steps.
- CSS is for paint only: colour, background, radius, shadow.
- Inside a Frame, never write display: flex or display: grid. Arrange things with Columns, Split,
  Inline, Tags, Table and footer. If none fits, say so; do not work around it in CSS.
- After changing a screen, run its grid test (expectOnGrid) and fix what it reports.
```

## Layout

```
src/                 the library
  system.ts          defineStyles: the style sheet, turned into CSS
  layout.ts          line breaking and block heights
  optimal.ts         paragraph-wide breaks for justified text
  measure.ts         height of a component tree, by arithmetic
  Text.tsx           the text block
  components.tsx     Frame, Section, Surface, Columns, Media, List, Table, …
  VirtualList.tsx    long lists
  testing.ts         expectOnGrid, for end-to-end tests
examples/            a Vite app that uses it
  Stage.tsx          the frame every example is shown in
  register.ts        registers the examples' style sheets for type checking
  gallery/           every component on one page
  mobile/            a phone screen on a 4pt grid
  dashboard/         stat cards, a table and a list, in columns that stack
  pricing/           a marketing page with three plans
  chat/              ten thousand messages in a virtual list
  print/             an A4 page in two justified columns
  readme/            the example from this README, running
e2e/                 Playwright tests: every example against its grid
tools/               command-line grid check and screenshots
```

## Commands

```
npm run dev          the examples, with hot reload
npm test             the library's unit tests
npm run test:e2e     every example, in a real browser, against its grid
npm run build        typecheck and build the examples
npx oxlint           lint
```

In the examples, press G to show the grid.
