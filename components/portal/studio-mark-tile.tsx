import type { CSSProperties } from 'react'
import own from './studio-mark.module.css'

/**
 * (the consistency round 2026-11-25 — REG-6388, A2-10 · A2-11: the portal drew a filled "U", the rail a lavender one, the signing head none)
 * **The studio's mark, one piece**: the brand kit's logo, else the studio's initial on the house tint (`--om-color-primary-variant`, the letter in
 * `--om-color-primary-default` — the client's pages set both from the studio's own colour, so there it is the studio's tint). Used by the rail's
 * studio block, the phone's avatar, the portal's header and sign-in, the signing pages' head. Server-safe. `className` sizes it (the host's box).
 */
export function StudioMarkTile({ name, logo, className, size, testId }: { name: string; logo?: string | null; className?: string
  /** a square of this many px, when the host's class doesn't size it */ size?: number; testId?: string }) {
  const box: CSSProperties | undefined = size ? { width: size, height: size, fontSize: Math.round(size * 0.44) } : undefined
  return (
    <span className={`${own.tile} ${className ?? ''}`.trim()} data-logo={logo ? '' : undefined} style={box} aria-hidden data-testid={testId}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logo ? <img src={logo} alt="" /> : name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
