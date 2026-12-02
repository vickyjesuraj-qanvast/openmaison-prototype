'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Icon } from './icon'
import styles from './disclosure.module.css'

/**
 * (the sales demo 2026-11-30, lane S — audit F4 · F10; Vicky: "build all the pending items as recommended") **A fold with a count.** A quiet text
 * row — a chevron, a title, "· n" when it holds n things — that opens what it holds in place. Closed, its content is not drawn but is still in the
 * document order for assistive tech (hidden); open, it is just the content. Used where a long page folds by card (Settings' long modules: closed
 * except the first, each with its count — "nothing hidden without a count") and where a developer's words wait behind "For your developer".
 * It owns no card box: the host's own card or section stays the host's. Nothing is removed — one press opens it.
 *
 * INVENTED COPY: none (the title and count are the host's).
 */
export function Disclosure({ title, count, defaultOpen = false, children, testId, className, titleAs: Title = 'span' }: {
  title: ReactNode
  /** how many things it holds — said after the title as "· n" (omit when the fold isn't a list) */
  count?: number
  defaultOpen?: boolean
  children: ReactNode
  testId?: string
  className?: string
  /** the element the title is drawn in, so a host's heading outline stays (default a span) */
  titleAs?: 'span' | 'h2' | 'h3'
}) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  /* an address that lands inside the fold (`#invoices`, a door's hash) opens it */
  useEffect(() => {
    const land = () => {
      const h = decodeURIComponent(window.location.hash.slice(1))
      const t = h ? document.getElementById(h) : null
      if (t && root.current?.contains(t)) setOpen(true)
    }
    const frame = requestAnimationFrame(land)
    window.addEventListener('hashchange', land)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('hashchange', land) }
  }, [])
  const head = (
    <button type="button" className={styles.head} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} data-testid={testId ? `${testId}-toggle` : undefined}>
      <Icon name={open ? 'expand_less' : 'expand_more'} size={20} />
      <span className={styles.title}>{title}{count !== undefined ? <span className={styles.count}> · {count}</span> : null}</span>
    </button>
  )
  return (
    <div ref={root} className={className ? `${styles.root} ${className}` : styles.root} data-open={open ? 'true' : 'false'} data-testid={testId}>
      {Title === 'span' ? head : <Title className={styles.heading}>{head}</Title>}
      <div id={id} className={styles.body} hidden={!open}>{children}</div>
    </div>
  )
}
