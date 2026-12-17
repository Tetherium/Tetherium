// Assign leftover squares in order of largest remainder. A stable sort
// preserves the legend order when two languages have equal remainders.
export function languageSquares(sizes) {
  const total = sizes.reduce((sum, bytes) => sum + bytes, 0)
  if (!total) return sizes.map(() => 0)

  const counts = sizes.map(bytes => Math.floor(bytes * 100 / total))
  const remaining = 100 - counts.reduce((sum, count) => sum + count, 0)
  const order = sizes.map((bytes, index) => ({ index, remainder: (bytes * 100) % total }))
    .sort((a, b) => b.remainder - a.remainder)
  for (const { index } of order.slice(0, remaining)) counts[index]++
  return counts
}
