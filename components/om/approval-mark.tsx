'use client'

import type { ReactNode } from 'react'
import { Tag } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import styles from './approval-mark.module.css'

/**
 * (Round 19 — the whole-app audit 2026-12-03, the team's ask C; REG-8000) One look for "waits for approval", wherever an approval is shown:
 * a list's state, a card, a bell row, a Needs row, an editor's head. The audit found one state drawn six ways (grey caps in the quote
 * editor's head, a 3.1 : 1 yellow tag on lists, a purple bar, purple link text, grey "1 approval" text, a grey glyph in the bell) — and
 * studios missed it.
 *
 * Two variants of the DS Tag in the house's waiting tone (yellow — R10-1's "waits on the studio"; never purple, which is the action, the
 * place and what's on; never red, which is the studio's own overdue):
 * - `who="you"` — it waits on the reader, who can approve it: FILLED, "Waiting for you". Put the Approve verb beside it.
 * - `who="Dane Lim"` — it waits on someone else (you sent it, or can't approve it): OUTLINED, "Waiting for Dane". No verb.
 * - `who={null}` — it went to the studio's approvers, nobody by name: OUTLINED, "Waiting for approval".
 * The ink is darkened from the tag's own yellow to ≥ 4.5 : 1 on its ground (the DS yellow text alone reads ~3.1 : 1).
 *
 * The same tone for the pieces around it, as classes (compose them; never copy the colours): `approvalTone.disc` — a row's leading circle
 * (bell rows, Dashboard tiles); `approvalTone.bar` — a record's bar while an approval waits in it (the quote editor's, a template's);
 * `approvalTone.ink` — the tone's text colour for a count or a band head ("Waiting on you · 3").
 */
export type ApprovalWho = 'you' | string | null

const firstOf = (name: string) => name.trim().split(/\s+/)[0] ?? name

/** The mark's words: "Waiting for you" · "Waiting for Dane" · "Waiting for approval". */
export function approvalWords(who: ApprovalWho): string {
  if (who === 'you') return 'Waiting for you'
  if (who && who.trim()) return `Waiting for ${firstOf(who)}`
  return 'Waiting for approval'
}

export function ApprovalMark({ who, children, className, compact = false }: {
  who: ApprovalWho
  /** Other words in the same look (e.g. a list's stored status word "Waiting for approval"); defaults to `approvalWords(who)`. */
  children?: ReactNode
  className?: string
  /** A dense row: the glyph alone at 16 with the words as its accessible name — only where the row says the words elsewhere. */
  compact?: boolean
}) {
  const mine = who === 'you'
  const words = children ?? approvalWords(who)
  return (
    <Tag
      appearance={mine ? 'filled' : 'outlined'}
      color="yellow"
      iconStart={<Icon name="approval" size={16} weight={400} fill={mine} />}
      className={[styles.mark, mine ? styles.mine : styles.theirs, compact ? styles.compact : '', className ?? ''].filter(Boolean).join(' ')}
      data-approval={mine ? 'you' : 'other'}
      {...(compact && typeof words === 'string' ? { 'aria-label': words, title: undefined } : {})}
    >
      {compact ? null : words}
    </Tag>
  )
}

/** The tone's classes for the pieces around a mark (see the note above). */
export const approvalTone = { disc: styles.disc, bar: styles.bar, ink: styles.ink, button: styles.button } as const   // (Dane's review 2026-12-04) `button`: an outlined button in the tone
