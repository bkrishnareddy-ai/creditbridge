import { useId } from 'react'
import type { Country } from './domain'
import { motion, useReducedMotion } from 'motion/react'
import { studioEase } from './JourneyMotion'

const pages = [0, 1, 2, 3, 4]
const guides = [
  'M155 302C219 248 281 333 366 260S444 148 488 176',
  'M151 309C233 295 294 355 384 279S463 182 493 182',
  'M164 314C251 338 321 374 397 297S477 209 499 189',
]
const paper = 'M-108-63 57-88Q62-89 66-85L113 32Q115 37 108 39L-57 69Q-63 70-66 65L-112-56Q-114-61-108-63Z'
const angles = [-19, -13, -7, 1, 11]
const stock: Record<Country, { code: string; color: string }> = {
  India: { code: 'IN', color: '#761f37' },
  Philippines: { code: 'PH', color: '#8c484e' },
  Nigeria: { code: 'NG', color: '#6d443e' },
  Canada: { code: 'CA', color: '#9d7775' },
}

export function SourceIllustration({ country }: { country: Country }) {
  const appearance = stock[country]
  return <svg viewBox="0 0 290 220" aria-hidden="true" className="source-illustration">
    <g transform="translate(146 108)">
      <path d={paper} transform="translate(-12 25) rotate(-15)" fill="#ddc4b9" stroke="#bc9b96" />
      <path d={paper} transform="translate(-7 12) rotate(-7)" fill="#f1e2d4" stroke="#c9a9a2" />
      <path d={paper} fill={appearance.color} stroke="#ae7782" strokeWidth="1.4" />
      <path d="M-92-53 55-74M-84-34-25-44m-53 22 43-7m-19 85 147-25" stroke="#f2cebc" strokeWidth="2" opacity=".64" />
      <g transform="translate(48 -11) rotate(-10)">
        <circle r="26" fill="none" stroke="#eed0b8" strokeWidth="2" opacity=".78" />
        <text textAnchor="middle" y="8" fill="#f6e0c6" fontSize="23" fontWeight="600">{appearance.code}</text>
      </g>
    </g>
  </svg>
}

export function ConnectionInstrument({ origin, method, phase, found = [], interrupted = false }: {
  origin: Country; method: string; phase: number; found?: string[]; interrupted?: boolean
}) {
  const id = useId()
  const reduced = useReducedMotion()
  const step = interrupted ? 4 : Math.min(6, phase)
  const transition = { duration: reduced ? 0 : .30, ease: studioEase }
  return <figure className="connection-instrument archive-connection" data-phase={phase} data-interrupted={interrupted}>
    <svg viewBox="0 0 620 400" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'paper'} x1="1" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#fffdf5" /><stop offset=".46" stopColor="#f3e8dd" /><stop offset="1" stopColor="#d4b9aa" />
        </linearGradient>
        <linearGradient id={id + 'wine'} x1="0" y1="0" x2=".65" y2="1">
          <stop stopColor="#a65262" /><stop offset=".49" stopColor="#76203a" /><stop offset="1" stopColor="#3f1424" />
        </linearGradient>
        <linearGradient id={id + 'receiving'} x1="1" y1="0" x2="0" y2="1">
          <stop stopColor="#fffdf8" /><stop offset="1" stopColor="#ebd9d0" />
        </linearGradient>
        <radialGradient id={id + 'shadow'}>
          <stop stopColor="#542030" stopOpacity=".35" /><stop offset="1" stopColor="#542030" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + 'scan'}>
          <stop stopColor="#ffebd6" stopOpacity="0" /><stop offset=".52" stopColor="#ffebd6" stopOpacity=".56" /><stop offset="1" stopColor="#ffebd6" stopOpacity="0" />
        </linearGradient>
        <clipPath id={id + 'page'}><path d={paper} /></clipPath>
        <pattern id={id + 'tooth'} width="9" height="7" patternUnits="userSpaceOnUse">
          <path d="m0 2 2-.4m4 4 2.6-.55m-5 2 .9-.2" stroke="#875769" opacity=".34" strokeWidth=".45" />
        </pattern>
      </defs>
      <ellipse cx="315" cy="306" rx="259" ry="72" transform="rotate(-11 315 306)" fill={`url(#${id}shadow)`} />
      <path className="archive-contour" d="M56 278C134 126 412 71 552 129M80 317c88-145 359-194 478-133M102 350c98-136 332-179 450-122" />
      <g transform="translate(477 181)">
        <path d={paper} transform="translate(0 10)" fill="#c3a49b" opacity=".85" />
        <path d={paper} transform="translate(0 5)" fill="#d6bcb0" stroke="#dec9be" />
        <path d={paper} fill={`url(#${id}receiving)`} stroke="#cbb0a9" strokeWidth=".8" />
        <path d={paper} fill={`url(#${id}tooth)`} opacity=".32" />
        <path d="M-86-49 53-70 90 23-49 50Z" fill="none" stroke="#ad8290" opacity=".43" strokeDasharray="1.5 5" />
        <motion.g initial={false} animate={{ opacity: phase >= 2 && !interrupted ? 1 : .37 }} transition={transition}>
          <circle cx="36" cy="-23" r="19" fill="none" stroke="#9f5f72" />
          <circle cx="36" cy="-23" r="14.8" fill={phase >= 2 && !interrupted ? '#761f37' : 'none'} stroke="#ac7c89" strokeDasharray="1 3" />
          <motion.path d={phase >= 2 && !interrupted ? 'm29-23 4 4 8-9' : 'm29-23h14m-7-7v14'}
            fill="none" stroke={phase >= 2 && !interrupted ? '#fff3e8' : '#761f37'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      </g>
      {guides.map((route, i) => <g key={route}>
        <path d={route} className="rig-track" />
        <motion.path d={route} className="rig-signal" initial={false}
          animate={{ pathLength: [0, .25, .43, .6, .76, .91, 1][step], opacity: phase ? 1 : 0 }}
          transition={{ ...transition, delay: reduced ? 0 : i * .045 }} />
      </g>)}
      {pages.map(i => {
        const move = Math.max(0, Math.min(1, (step - i * .35 - 2) / (4 - i * .35)))
        const x = 189 + i * 4 + move * (275 - i * 4)
        const y = 209 - i * 12 - move * (35 - i * 9) + Math.sin(move * Math.PI) * (38 + i * 5)
        const angle = (angles[i] + (step === 1 ? 4 : 0)) * (1 - move)
        return <motion.g key={i} initial={false}
          animate={{ x, y, rotate: angle, scale: 1 - move * .07 }}
          transition={{ ...transition, delay: reduced ? 0 : i * .035 }}>
          <path d={paper} transform="translate(0 5)" fill={i === 4 ? '#491529' : '#b39186'} />
          <path d={paper} fill={`url(#${id}${i === 4 ? 'wine' : 'paper'})`} stroke={i === 4 ? '#ba7481' : '#fff9ef'} strokeWidth=".9" />
          <path d={paper} fill={`url(#${id}tooth)`} opacity=".7" />
          <path d="M-90-52 55-74M-54 55 94 28M-82-36 39-54m-114 31 103-15m-91 47 61-11m-56 23 36-7"
            fill="none" stroke={i === 4 ? '#ebc1b1' : '#996b70'} opacity=".69" strokeWidth=".72" />
          {i === 4 && <g clipPath={`url(#${id}page)`}>
            <g transform="skewX(20)"><motion.rect x="-145" y="-100" width="76" height="195"
              fill={`url(#${id}scan)`} initial={false}
              animate={{ x: phase >= 2 ? 244 : phase === 1 ? 127 : 0, opacity: phase === 1 && !reduced ? 1 : 0 }}
              transition={{ duration: reduced ? 0 : .44, ease: studioEase }} /></g>
          </g>}
          {i === 4 && <g transform="translate(41 2) rotate(-11)" fill="none" stroke="#ecd0b9" strokeWidth="1">
            <ellipse rx="23" ry="19" /><ellipse rx="19" ry="15" strokeDasharray=".8 1.7" />
            <path d="M-10 6V1a5 5 0 0 1 10 0v5m-1 0V1A5 5 0 0 1 9 1v5m-19 3H9" strokeWidth="1.3" />
          </g>}
        </motion.g>
      })}
      {interrupted && <path d="m349 315 20 20m0-20-20 20" fill="none" stroke="#a1252d" strokeLinecap="round" strokeWidth="3" />}
    </svg>
    <figcaption><span>Source<strong>{origin}{method && <small> · {method}</small>}</strong></span><span>Destination<strong>Canada</strong></span></figcaption>
    {found.length > 0 && <ul className="retrieval-institutions" aria-label="Institutions listed in the records">{found.map(name => <li key={name}>{name}</li>)}</ul>}
  </figure>
}
