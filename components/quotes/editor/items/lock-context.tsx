'use client'

import { createContext, useContext } from 'react'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { linesLockLine, linesLockRule, REVIEW_LINE, REVIEW_RULE, textLockLine } from '@/lib/quotes/policy'
import styles from './items-section.module.css'

/**
 * (the pending calls build 2026-11-03 — card c06, his call 6; reverses REG-624 Q-04's "no hard lock" for Confirmed and Signed only) Once the
 * client confirmed or signed, the quote's lines, its Terms and its Notes read only — the editor hands every section this lock, and the server
 * refuses the same writes (app/quotes/items-actions.ts · text-actions.ts). Revise — new version is the way to change them. Copy name, Show full
 * content and Comment stay on a line; folds, the table's view, Files, Activity and the status menu stay as they are.
 */
export type QuoteLock = {
  /** the quote's status — Confirmed or Signed when locked */
  status: string
  /** the client's name, as the lock lines say it ("as Ryan signed them") */
  client: string
  /** a variation order: its Confirmed is "approved" */
  variation: boolean
  /** Revise — new version (the banner's own press) */
  onRevise: () => void
  /** (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`) The viewer reads the quote only because it waits on their answer: the same read-only sections, in that
      member's words (no Revise — it isn't theirs to change); folds and the table's view stay this page's own (the server keeps nothing of theirs). */
  review?: boolean
}
export const QuoteLockContext = createContext<QuoteLock | null>(null)
/** The lock while the quote is Confirmed or Signed, else null. */
export const useQuoteLock = () => useContext(QuoteLockContext)
/** The server's words, said before a write is sent (a page left open, a key that reaches a cell). */
export const lockRuleOf = (lock: QuoteLock) => (lock.review ? REVIEW_RULE : linesLockRule(lock.status, lock.variation))
/** A press the lock refuses, said in full: the rule, and — for a quote the client agreed — that revising is the way. */
export const lockAsk = (lock: QuoteLock, what: string) => (lock.review ? REVIEW_RULE : `${lockRuleOf(lock)} — ${what}, revise`)

/** (Round 19, DOC-12 — REG-8091) The Items card's lock, said by the glyph alone in its head; the sentence is its tooltip. The banner above says "Signed by {who} — locked" and
    holds the one Revise, so this card no longer says "Signed" again nor offers a second Revise (`lock-revise` moved to the banner's own press). */
export function LockMark({ lock }: { lock: QuoteLock }) {
  if (lock.review) return null
  const words = linesLockLine(lock.status, lock.client, lock.variation)
  return (
    <Tooltip label={words} tap>
      <span role="note" tabIndex={0} aria-label={words} data-testid="lock-line" style={{ display: 'inline-flex', verticalAlign: 'middle' }}>
        <Icon name="lock" size={20} weight={300} />
      </span>
    </Tooltip>
  )
}

/** The lock line — the Items card's (and Terms' and Notes') note row: the lock glyph, what stays, and Revise — new version. */
export function LockLine({ lock, what = 'lines', inBody = false }: { lock: QuoteLock; /** (Round 19, DOC-12) 'lines' only: say it in the body — where the card's head (and its `LockMark`) is not drawn, a phone's step screen and the expanded page */ inBody?: boolean; /** (Yash's designs 2026-11-05, B14) 'details' — General info's · (Cut 8 — c6p) 'payments' — the schedule's */ what?: 'lines' | 'terms' | 'notes' | 'details' | 'payments' }) {
  if (lock.review) return (
    <p className={styles.printNote} role="note" data-testid={what === 'lines' ? 'lock-line' : `lock-line-${what}`} data-review="">
      <Icon name="lock" size={20} weight={300} />
      <span>{REVIEW_LINE}</span>
    </p>
  )
  if (what === 'lines') return inBody ? (   // (Round 19, DOC-12) otherwise the Items card's lock is `LockMark` in its head; here the sentence stays in the body (the foot holds the one Revise)
    <p className={styles.printNote} role="note" data-testid="lock-line">
      <Icon name="lock" size={20} weight={300} />
      <span>{linesLockLine(lock.status, lock.client, lock.variation)}</span>
    </p>
  ) : null
  return (
    <p className={styles.printNote} role="note" data-testid={`lock-line-${what}`}>
      <Icon name="lock" size={20} weight={300} />
      <span>{textLockLine(lock.status, lock.client, what, lock.variation)}</span>
      <button type="button" className={styles.printNoteLink} onClick={lock.onRevise} data-testid="lock-revise">Revise — new version</button>
    </p>
  )
}
