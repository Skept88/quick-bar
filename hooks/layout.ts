// The icon row never wraps: what does not fit goes behind a "more" button.
export const MORE = '⋯'

export const layout = (columns: number, cats: readonly string[]) => {
  const narrow = columns < 60
  // Text cells one icon needs; Skills and Edit always keep their places.
  const room = Math.max(1, Math.floor(columns / (narrow ? 4 : 5)) - 2)
  const shown = cats.length <= room ? [...cats] : cats.slice(0, room - 1)
  return { narrow, shown, hidden: cats.slice(shown.length), size: narrow ? 18 : 22 }
}
