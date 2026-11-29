import type { CSSProperties } from 'react'
import { Line, deskOnly, phoneOnly } from '@/components/shell/ghost-kit'
import k from '@/components/shell/ghost-kit.module.css'

type W = number | `${number}%`
/**
 * (REG-708; pending modules S27) A paragraph of data as a ghost: its lines stacked with no gap inside ONE element carrying the page's own class
 * (and its module's `ghostLines`), so the block is as tall as the page's paragraph where it wraps — a line drawn everywhere, a `[w, 'phone']`
 * line only in a phone's column, a `[w, 'desk']` line only at a desk. The same in a page's loader and its reveal (no data).
 */
export function GhostLines({ className, lines, lh = 20, h = 12, phoneLh }: { className?: string; lines: (W | [W, 'phone' | 'desk'])[]; lh?: number; h?: number
  /** (the phone pass 2026-11-29, a bug fix — additive) a phone's line box where the paragraph reads at another size there (a help sentence at 14
      on a phone, REG-7402: 20, where the desk's 12 took 16) — each line `lh` at ≥768 and this ≤767 */
  phoneLh?: number }) {
  const box = phoneLh === undefined ? lh : null
  const line = phoneLh === undefined ? undefined : { height: 'var(--ghost-lh)' }
  return (
    <span className={phoneLh === undefined ? className : `${className ?? ''} ${k.lhPhone}`} style={phoneLh === undefined ? undefined : { '--ghost-lh-desk': `${lh}px`, '--ghost-lh-phone': `${phoneLh}px` } as CSSProperties}>
      {lines.map((l, i) => (Array.isArray(l) ? <Line key={i} w={l[0]} lh={box} h={h} style={line} className={l[1] === 'phone' ? phoneOnly : deskOnly} /> : <Line key={i} w={l} lh={box} h={h} style={line} />))}
    </span>
  )
}
