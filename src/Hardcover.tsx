import type { ReactNode } from 'react'

export function Hardcover({ front, back, faceClass = '' }: { front: ReactNode; back?: ReactNode; faceClass?: string }) {
  return <div className="hardcover-board">
    <div className={`hardcover-front ${faceClass}`}>{front}</div>
    <div className="hardcover-back" aria-hidden="true">{back}</div>
    <span className="hardcover-edge hardcover-edge-out" aria-hidden="true" />
    <span className="hardcover-edge hardcover-edge-top" aria-hidden="true" />
    <span className="hardcover-edge hardcover-edge-bottom" aria-hidden="true" />
  </div>
}
