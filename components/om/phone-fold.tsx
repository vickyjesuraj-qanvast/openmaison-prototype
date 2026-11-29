'use client'

import { useState, type ElementType, type ReactNode } from 'react'
import { Words } from '@/components/shell/ghost-kit'
import styles from './phone-fold.module.css'

/**
 * (the phone pass 2026-11-29 — a house piece since the landing, from Settings' heads; Vicky: "fix all the pages … purely from the mobile experience pov"; the phone standard's rule 5, "words before
 * content stay short") A help paragraph that a phone folds to its first sentence and a *More* press — the rest one press away, never deleted.
 * A desk (≥768) draws the paragraph exactly as before: the press is not drawn and the rest runs on inline, so 1440 is byte-identical. The fold
 * is CSS (`@media (max-width: 767px)`), so the server's first paint is already the phone's shape — no flash, no layout shift.
 *
 * INVENTED COPY (REG-7380): "More" · "Less".
 */
export const FOLD_WORDS = { more: 'More', less: 'Less' } as const

/** A text's first sentence and the rest — split after the first `.`, `!` or `?` that ends a sentence (followed by a space and a capital, a
    quote or a digit), so "S$ 1.5" or "e.g. walnut" never split. No sentence end: the whole text, nothing to fold. */
export function firstSentence(text: string): [string, string] {
  const m = /^([\s\S]+?[.!?])\s+(?=[A-Z0-9“"‘(])([\s\S]+)$/.exec(text.trim())
  return m ? [m[1]!, m[2]!] : [text, '']
}

/** The fold's press — an inline text button after the first sentence; a phone's only (a desk never draws it). */
export function FoldPress({ open, onToggle, controls, testId = 'phone-fold-more' }: { open: boolean; onToggle: () => void; controls?: string; testId?: string }) {
  return (
    <button type="button" className={styles.press} aria-expanded={open} aria-controls={controls} onClick={onToggle} data-testid={testId}>
      {open ? FOLD_WORDS.less : FOLD_WORDS.more}
    </button>
  )
}

/**
 * A help line with a phone fold: `<FoldText className={…}>{text}</FoldText>` — the element and its class are the page's own, so the desk is
 * unchanged. A text of one sentence draws as it always did (nothing to fold). `min` (letters) leaves a short text whole on a phone too.
 */
export function FoldText({ children: text, className, as: Tag = 'span', min = 140, testId, pressTestId, after }: {
  children: string
  className?: string
  as?: ElementType
  /** below this many letters the text is short enough to read whole on a phone */
  min?: number
  testId?: string
  /** the More press's handle (default `phone-fold-more`) */
  pressTestId?: string
  /** what follows the text in the same paragraph (a sentence with a HelpLink) — part of the rest: folded with it on a phone */
  after?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [first, rest] = firstSentence(text)
  if ((!rest && !after) || text.length < min) return <Tag className={className} data-testid={testId}>{text}{after}</Tag>
  return (
    <Tag className={`${className ?? ''} ${styles.fold}`} data-fold={open ? 'open' : 'shut'} data-testid={testId}>
      {/* a desk reads one run of text, exactly as before (a split at the sentence moved its letters by a subpixel); a phone reads the split */}
      <span className={styles.whole}>{text}{after}</span>
      <span className={styles.split}>{first}<span className={styles.rest}>{' '}{rest}{after}</span>{' '}<FoldPress open={open} onToggle={() => setOpen((o) => !o)} testId={pressTestId} /></span>
    </Tag>
  )
}

/** The fold's class names, for a host that folds more than one text (a Settings module's head): `rest` hides while shut on a phone. */
export const foldClass = styles

/** (REG-708) A `FoldText` as its page's ghost draws it — the same split, the same classes, so a phone's ghost shows the first sentence and
    *More* where the page does, and a desk's the whole text. */
export function FoldWordsGhost({ text, className, as: Tag = 'span', min = 140 }: { text: string; className?: string; as?: 'span' | 'p'; min?: number }) {
  const [first, rest] = firstSentence(text)
  if (!rest || text.length < min) return <Words as={Tag} className={className}>{text}</Words>
  return (
    <Tag className={`${className ?? ''} ${styles.fold}`} data-fold="shut" aria-hidden>
      <span className={styles.whole}><Words>{text}</Words></span>
      <span className={styles.split}><Words>{first}</Words><span className={styles.rest}><Words>{` ${rest}`}</Words></span>{' '}<span className={styles.press}><Words>{FOLD_WORDS.more}</Words></span></span>
    </Tag>
  )
}
