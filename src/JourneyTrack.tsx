import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'

export function JourneyTrack({ label, labels, active, completed }: {
  label: string
  labels: readonly string[]
  active: number
  completed: readonly boolean[]
}) {
  const advanced = completed.every(Boolean) ? labels.length - 1 : active
  return <ol className="journey-track" aria-label={label}
    style={{ '--count': labels.length, '--advance': Math.max(0, advanced) / (labels.length - 1) } as CSSProperties}>
    {labels.map((item, index) => <li key={item} aria-current={index === active ? 'step' : undefined} data-complete={Boolean(completed[index])}>
      <span className="journey-station" aria-hidden="true">{completed[index] ? <Check size={14} strokeWidth={2} /> : index + 1}</span>
      <span>{item}{completed[index] && <span className="sr-only">, complete</span>}</span>
    </li>)}
  </ol>
}
