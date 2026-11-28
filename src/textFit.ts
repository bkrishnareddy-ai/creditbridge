function wrapWords(context: CanvasRenderingContext2D, words: string[], width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const joined = line ? line + ' ' + word : word
    if (line && context.measureText(joined).width > width) { lines.push(line); line = word }
    else line = joined
  }
  if (line) lines.push(line)
  return lines
}

export function fitWords(context: CanvasRenderingContext2D, text: string, width: number,
  maximum: number, maxLines: number, setFont: (size: number) => string) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  let top = maximum
  let bottom = .1
  function measure(size: number) {
    context.font = setFont(size)
    const lines = wrapWords(context, words, width)
    return { size, lines, fits: lines.length <= maxLines && words.every(word => context.measureText(word).width <= width) }
  }
  let result = measure(top)
  if (result.fits) return result
  result = measure(bottom)
  for (let i = 0; i < 12; i++) {
    const sample = measure((top + bottom) / 2)
    if (sample.fits) { result = sample; bottom = sample.size }
    else top = sample.size
  }
  context.font = setFont(result.size)
  return result
}
