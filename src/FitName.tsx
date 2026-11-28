import { Fragment, useLayoutEffect, useRef } from 'react'
import { fitWords } from './textFit'

let measuringContext: CanvasRenderingContext2D | null = null

export function FitName({ name, lines = 2, className = '' }: { name: string; lines?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const element = ref.current!
    measuringContext ??= document.createElement('canvas').getContext('2d')
    const context = measuringContext
    if (!context) return
    let disposed = false
    function measure() {
      if (disposed || !element.clientWidth || !context) return
      const style = getComputedStyle(element)
      const fontSize = parseFloat(style.fontSize)
      const font = (size: number) => `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`
      const value = fitWords(context, name, element.clientWidth - 1, fontSize, lines, font)
      element.style.setProperty('--name-fit', `${value.size / fontSize}em`)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    void document.fonts.ready.then(measure)
    return () => { disposed = true; observer.disconnect() }
  }, [name, lines])
  return <span ref={ref} className={`fit-name ${className}`} data-name-lines={lines}><span>
    {name.trim().split(/\s+/).map((word, index) => <Fragment key={index}>{index > 0 ? ' ' : ''}<span>{word}</span></Fragment>)}
  </span></span>
}
