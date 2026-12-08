import { useEffect, useRef } from 'react'

export function PresentationSpotlight() {
  const layer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const overlay = layer.current!
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const supportsPopover = typeof overlay.showPopover === 'function'
    let enabled = false
    let pointer: { x: number; y: number } | undefined
    let x = 0
    let y = 0
    let frame = 0
    let lastTime = 0

    const paint = () => {
      overlay.style.setProperty('--spotlight-x', `${x}px`)
      overlay.style.setProperty('--spotlight-y', `${y}px`)
    }

    const follow = (time: number) => {
      frame = 0
      if (!pointer) return

      const dx = pointer.x - x
      const dy = pointer.y - y
      if (reducedMotion.matches || Math.hypot(dx, dy) < 0.5) {
        x = pointer.x
        y = pointer.y
      } else {
        const progress = 1 - Math.exp(-(time - lastTime) / 38)
        x += dx * progress
        y += dy * progress
        lastTime = time
        frame = requestAnimationFrame(follow)
      }
      paint()
    }

    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      pointer = { x: event.clientX, y: event.clientY }
      if (enabled && !frame) {
        lastTime = performance.now()
        frame = requestAnimationFrame(follow)
      }
    }

    // Native dialogs join the top layer above any popover that is already open.
    const dialogs = new MutationObserver(records => {
      if (records.some(({ target }) => target instanceof HTMLDialogElement && target.open)) {
        overlay.hidePopover()
        overlay.showPopover()
      }
    })

    const toggle = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 's' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.composedPath()[0]
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select, [role="textbox"]'))) return

      // Keep the spotlight shortcut from interrupting the landing film's keyboard cancellation handler.
      event.stopPropagation()
      if (event.repeat) return

      enabled = !enabled
      if (enabled) {
        x = pointer?.x ?? window.innerWidth / 2
        y = pointer?.y ?? window.innerHeight / 2
        paint()
        overlay.hidden = false
        if (supportsPopover) {
          overlay.showPopover()
          dialogs.observe(document.body, { subtree: true, attributeFilter: ['open'] })
        }
      } else {
        dialogs.disconnect()
        if (supportsPopover) overlay.hidePopover()
        overlay.hidden = true
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    window.addEventListener('pointermove', move, { capture: true, passive: true })
    window.addEventListener('keydown', toggle, true)
    return () => {
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('keydown', toggle, true)
      dialogs.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return <div ref={layer} hidden popover="manual" aria-hidden="true" data-presentation-spotlight
    style={{
      position: 'fixed', inset: 0, zIndex: 2147483647, pointerEvents: 'none',
      width: 'auto', height: 'auto', maxWidth: 'none', maxHeight: 'none', margin: 0, padding: 0, border: 0,
      background: 'radial-gradient(circle at var(--spotlight-x) var(--spotlight-y), transparent 96px, rgb(0 0 0 / 65%) 124px)',
    }} />
}
