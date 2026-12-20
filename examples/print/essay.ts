export type EssayBlock = { kind: 'para'; text: string } | { kind: 'subhead'; text: string }

export const essay = {
  series: 'Notes on Typography',
  title: 'The Invisible Grid',
  deck: 'On the measure, the baseline, and the decisions a reader should never have to notice.',
  colophon:
    'Set in EB Garamond, eleven on fifteen point. Lines broken by Pretext, baselines placed by Capsize.',
  blocks: [
    {
      kind: 'para',
      text: 'A printed page is a quiet agreement between the reader and the person who set it. Nothing on it is there by accident. The width of the column, the space between the lines, the distance from the last line to the edge of the paper: each was chosen, and each was chosen in relation to the others. When the agreement holds, the reader notices none of it. The eye moves, the argument arrives, and the page disappears behind what it says.',
    },
    {
      kind: 'para',
      text: 'On a screen the agreement is looser. Text is poured into a box and the box decides for itself how tall it will be. A heading sits a little higher than intended because its font carries more room above the capitals than the one beside it. A paragraph ends three pixels short of the picture next to it. No single fault is large, but together they give the page a slight tremor, the look of something assembled rather than composed.',
    },
    { kind: 'subhead', text: 'The measure' },
    {
      kind: 'para',
      text: 'The compositor’s first decision is the measure, the length of the line. Too long, and the eye loses its place on the journey back to the left margin. Too short, and the sentence is chopped into fragments before it can gather any rhythm. Somewhere between forty-five and seventy-five characters the line is long enough to carry a thought and short enough to be taken in at a glance.',
    },
    {
      kind: 'para',
      text: 'A justified column makes a further demand. Every line must end at the same place, so the spaces between words have to stretch or shrink to make up the difference. A good line hides the adjustment. A bad one opens holes that run down the column like cracks in plaster, and the only cure is to break a word. Hyphenation is not a failure of the setting. It is how the setting keeps its colour even.',
    },
    { kind: 'subhead', text: 'The baseline' },
    {
      kind: 'para',
      text: 'The second decision is the leading, the distance from one baseline to the next. The word comes from the strips of lead that hand compositors slipped between rows of type, and the idea has outlived the metal. Fix that distance and repeat it down the page, and you have a grid: a ruled sheet that nobody sees, on which every line of every column sits.',
    },
    {
      kind: 'para',
      text: 'The grid is what lets two columns stand side by side without quarrelling. Read across the gutter and the lines meet. Hold the sheet to the light and the lines on the back fall behind those on the front. A title may be four times the size of the text, but its capitals still rest on a line the text will use further down, and they rise to another. The large letter that opens a chapter stands on the third baseline and reaches exactly to the top of the first.',
    },
    {
      kind: 'para',
      text: 'None of this can be done by guessing. To place a letter on a line you must know where in its box the letter actually sits, and to know how far a column will run you must know where each line will break. For a long time the only way to learn either on a screen was to draw the text and then measure what had been drawn. This page was set the other way round. Its lines were broken by arithmetic before anything was shown, and each was placed on the grid by the measurements of the typeface itself.',
    },
    {
      kind: 'para',
      text: 'That is all a grid is: a set of decisions taken once and kept. The reader will never see it. The reader will only find that the page is calm, and go on reading.',
    },
  ] satisfies EssayBlock[],
}
