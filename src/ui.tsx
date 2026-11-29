import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight, CircleAlert, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'motion/react'

export function Mark({ size = 27 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" fill="none">
    <path d="M4 29V21a10 10 0 0 1 20 0v8M16 29v-8a10 10 0 0 1 20 0v8M4 33h32" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" />
  </svg>
}

export function Brand({ to = '/' }: { to?: string }) {
  return <Link className="brand" to={to} aria-label="CreditBridge home"><Mark />CreditBridge</Link>
}

export function PageHeading({ label, title, description, action }: { label?: string; title: string; description?: string; action?: ReactNode }) {
  return <header className="page-heading">
    <div>{label && <p className="eyebrow">{label}</p>}<h1 tabIndex={-1}>{title}</h1>{description && <p className="lede">{description}</p>}</div>
    {action}
  </header>
}

export function ActionLink({ to, children, secondary = false }: { to: string; children: ReactNode; secondary?: boolean }) {
  const reduce = useReducedMotion()
  return <Link className={`button ${secondary ? 'secondary' : 'primary'}`} to={to} viewTransition={!reduce}>{children}<ArrowRight size={17} aria-hidden="true" /></Link>
}

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <div className={`notice ${error ? 'notice-error' : ''}`} role={error ? 'alert' : undefined}><CircleAlert size={17} aria-hidden="true" /><div>{children}</div></div>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

export function Consent({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="consent-field"><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
    <span><strong>Allow local sharing</strong><small>Turning this off revokes all active permissions.</small></span></label>
}

export function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current!
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const viewport = window.visualViewport
    const compact = matchMedia('(max-width: 680px)')
    const fitToKeyboard = () => {
      if (compact.matches && viewport?.scale === 1 && document.documentElement.clientHeight - viewport.height > 120) {
        dialog.style.setProperty('--dialog-keyboard-inset', `${Math.max(0, document.documentElement.clientHeight - viewport.height - viewport.offsetTop)}px`)
        dialog.style.setProperty('--dialog-visible-height', `${viewport.height}px`)
      } else {
        dialog.style.removeProperty('--dialog-keyboard-inset')
        dialog.style.removeProperty('--dialog-visible-height')
      }
    }
    dialog.showModal()
    viewport?.addEventListener('resize', fitToKeyboard)
    return () => {
      viewport?.removeEventListener('resize', fitToKeyboard)
      if (dialog.open) dialog.close()
      if (opener?.isConnected) opener.focus()
    }
  }, [])
  return <dialog ref={ref} aria-labelledby={id} onCancel={event => { event.preventDefault(); close() }}>
    <div className="dialog-heading"><h2 id={id}>{title}</h2><button className="icon-button" type="button" onClick={close} aria-label="Close dialog"><X size={20} /></button></div>
    {children}
  </dialog>
}

export function Confirm({ title, children, label, close, onConfirm }: {
  title: string; children: ReactNode; label: string; close: () => void; onConfirm: () => void
}) {
  return <Dialog title={title} close={close}><p className="muted">{children}</p>
    <div className="actions mt-6"><button className="button secondary" onClick={close}>Cancel</button>
      <button className="button danger" onClick={onConfirm}>{label}</button></div>
  </Dialog>
}

export function FolioImprint() {
  return <span className="folio-imprint" aria-hidden="true">
    {Array.from({ length: 12 }, (_, ring) => <i key={ring} style={{ '--ring': ring } as CSSProperties} />)}
  </span>
}

export function downloadText(name: string, content: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
