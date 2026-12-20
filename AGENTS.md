# Working on this repo

`stupid-styles`: a React library for exact typography: text sits on a baseline grid, and the
height of everything is known before it renders. `src/` is the library,
`examples/` is a Vite app that uses it. Read `README.md` for the API.

## The rules of the library

These are the point of the project. A change that breaks one is wrong, however
convenient.

1. **No spacing props.** Components take content, never a size, gap, margin,
   padding or `style`. If a design needs a new size, it goes in the style sheet
   (`defineStyles` in `src/system.ts`), in whole grid steps.
2. **No measuring the DOM.** No `getBoundingClientRect`, `ResizeObserver`,
   `offsetHeight`, refs for layout or `useLayoutEffect`. Widths are handed down
   through context and heights are arithmetic (`src/measure.ts`). The only
   things read from the browser are the window size (`useViewport`) and a
   list's scroll position (`VirtualList`).
3. **Layout only.** Colour, radius and shadow belong to the user's CSS, through
   `className`. The library's layout declarations are `!important` so that CSS
   can paint but cannot move anything.
4. **Hard to misuse.** A mistake should be a thrown error that says what to do
   instead, not a layout that is quietly off. Keep error messages that way.
5. **No flex or grid inside a `<Frame>`.** Users and examples never write
   `display: flex` or `display: grid` for anything in a frame; the library
   locks those declarations on its elements. (The chrome around an example,
   such as `examples/Stage.tsx`, is outside the frame and is ordinary CSS.)
   Arrangements come from components: `Frame`, `Section` and `Surface` stack,
   `Columns` makes equal columns that stack when narrow (`joined` for touching
   ones), `Split` puts text at both ends of a line, `Inline` and `Tags` wrap
   small things into rows, `Table` sets data, and `footer` pins to the bottom.
   The README section "Layout without flex and grid" lists what is not
   supported yet: unequal columns, a wrapping card grid, a row of arbitrary
   components, alignment, and several button patterns. When a design needs one
   of those, do not fake it with CSS in an example. Add a component to `src/`
   that takes content and no sizes, works out its widths and heights by
   arithmetic, registers a height rule in `measures`, and is covered by the
   e2e tests; or tell the user it is not supported.
6. **Examples contain no sizes.** Screens in `examples/` are composition only;
   their sizes live in their `ui.ts` style sheets. Each example has its own
   folder, is shown inside `examples/Stage.tsx`, and adds its style sheet to
   `examples/register.ts`.

## Checking your work

A layout that looks right is not evidence. After any change to `src/` or to an
example, run all of these and read the output:

```
npm run build       # typecheck, then build the examples
npm run build:lib   # build the package itself into lib/ (also runs on npm install)
npx oxlint          # lint
npm test            # unit tests (vitest): the style sheet's arithmetic
npm run test:e2e    # Playwright: every example, in a real browser, against its grid
```

`npm run test:e2e` builds the examples and serves them itself on port 5198. It
checks that every baseline, and the top and height of every block, is on the
grid, that no line overflows, and that no text sits outside a text block. A
failure lists each element, where it is, and how far off.

When you add an example, add it to `e2e/grid.e2e.ts`. When you add a component,
put it in `examples/gallery/` so the tests cover it.

## Tools

Standalone scripts in `tools/`, for looking at a page that is already running
(start one with `npm run dev -- --port <port>`):

```
node tools/check-grid.mjs <url> [<url>...]     # the same check as the e2e tests, on any URL
node tools/check-grid.mjs <url> --json         # every problem, as JSON
node tools/screenshot.mjs <url> out.png --full # a screenshot, once the fonts are in
```

- Add `?grid` to an example's URL to draw its grid and mark every baseline, e.g.
  `http://localhost:<port>/?grid#gallery`. Take a screenshot of that when you
  need to see where something sits.
- `check-grid` exits 0 when everything is on the grid, 1 when something is off
  and 2 when it could not check. Use `--width` to check a narrow window.
- For a page not built from `<Frame>`, say what to look at:
  `--root <selector> --lines <selector> --grid <px>`.
- The tools use Chromium if it is installed, `CHROME_PATH` if set, and
  otherwise Playwright's browser (`npx playwright install chromium`).

The check itself is `src/testing.ts`, which is also what users of the library
import in their own end-to-end tests. Keep it free of imports.

## Conventions

- TypeScript with erasable syntax only, no semicolons, single quotes, 2 spaces.
  Do not run a formatter with default settings over the repo.
- Comments say why, in plain words. Every exported function and every prop has
  a doc comment, because the people and agents using the library read those first.
- Style classes are `prefix-name`; the library's structural classes are
  `prefix--name`. Keep them apart.
- Browsers lay out in 1/64px steps and round font metrics to whole pixels. The
  trims in `src/system.ts` allow for both. Do not simplify that arithmetic
  without running the e2e tests.
- Only one dev server per project can run at a time (Vite enforces it), and the
  default port may be taken. Pass `--port`.
