'use client'

import { Fragment, type ReactNode } from 'react'
import type { ListDivider } from '@/lib/listing-divider'
import { Button } from '@/components/ds'
import { FoldText } from '@/components/om/phone-fold'
import type { Next } from './cost-tables'
import plan from '@/components/company/plan/plan.module.css'
import c from './finance-cards.module.css'

/**
 * (the calm UI build 2026-10-27 — 5-10 · T-15, his "make it absolutely simple") A Finance list on a phone, on the Leads card model
 * (components/leads/lead-cards.tsx — its card, composed): line 1 the record's name (a tap opens it) and its amount, line 2 the project and when it is
 * due (red only when it is ours and late), its status chip with the status words, then ONE text verb — the ⋮ in the head's corner (REG-7323) — never the table turned sideways
 * into six label lines. The section head is the house table's (plan.module.css), so the page and its ghost keep their places. Every value a
 * row's cells showed is on its card; each card keeps its row's marks (`data-po` · `data-bill` · … · `data-focus`) and the cells' testids.
 * Desks and tablets keep the tables; this is ≤767 only (the house `MOBILE`).
 */
export type FinanceCard = {
  /** The record's name — a tap opens it. */
  title: ReactNode
  open?: () => void
  /** the name's testid, as its desk cell has it (`po-open` · `bill-open` · …) */
  openTestId?: string
  /** a line under the name that belongs to it — a PO's title, a bill's reference */
  sub?: ReactNode
  amount?: ReactNode
  /** the project · when it is due — the facts after the name */
  line?: ReactNode
  /** (Projects on the move 2026-11-02, P-16) a line of its own under the facts — Needs your attention's *What to know*, a variation order's change,
      a payment's share and GST — at 14, wrapping */
  note?: ReactNode
  status?: ReactNode
  next?: Next
  /** (Projects on the move 2026-11-02, P-16) the verb waits while its step runs (the row's `isDisabled`), and a channel's glyph before its words
      (Needs your attention's Remind, as its row draws it) */
  busy?: boolean
  nextIcon?: ReactNode
  /** (the restore 2026-10-31 — R-273 · R-274) a second text button after the verb — Client payments' Open / View receipt, as the row's cell has it */
  also?: Next
  menu?: ReactNode
  /** a reversed or void record reads struck through */
  faint?: boolean
}

export function FinanceCards<T>({ title, help, actions, rows, rowKey, card, empty, noResults, testId, rowAttrs, divider = null }: {
  title: string
  help?: ReactNode
  actions?: ReactNode
  rows: readonly T[]
  rowKey: (r: T) => string
  card: (r: T) => FinanceCard
  empty: ReactNode
  noResults?: ReactNode
  testId: string
  rowAttrs?: (r: T) => Record<string, string | undefined>
  /** (round 19, ST-05 — REG-8330) the quiet divider before the closed records, as the table draws it */
  divider?: ListDivider | null
}) {
  return (
    <section className={plan.section} aria-label={title} data-testid={testId}>
      <div className={plan.sectionHead}>
        <div className={plan.sectionTitles}>
          <h2 className={plan.sectionTitle}>{title}</h2>
          {help ? <HelpFold help={help} /> : null}
        </div>
        {actions ? <div className={plan.sectionTools}>{actions}</div> : null}
      </div>
      {rows.length === 0 ? noResults ?? <p className={plan.empty}>{empty}</p> : (
        <ul className={c.list} aria-label={title}>
          {rows.map((r, i) => {
            const s = card(r)
            return (
              <Fragment key={rowKey(r)}>
              {divider && divider.at === i ? <li className={c.divider} role="presentation" data-testid="list-divider"><span className={c.dividerLabel} data-testid="list-divider-label">{divider.label}</span></li> : null}
              <li className={c.card} data-card="" data-faint={s.faint ? '' : undefined} {...(rowAttrs?.(r) ?? {})}>
                <div className={c.head}>
                  <span className={c.names}>
                    {s.open ? <button type="button" className={c.name} onClick={s.open} data-testid={s.openTestId}>{s.title}</button> : <span className={c.nameText}>{s.title}</span>}
                    {s.sub ? <span className={c.sub}>{s.sub}</span> : null}
                  </span>
                  {s.amount ? <span className={c.amount}>{s.amount}</span> : null}
                  {/* (the phone pass 2026-11-29 — REG-7323, the phone standard's card) the ⋮ takes the card's top-right corner, after the amount — it
                      stood at the foot's start, and alone on a line of its own where a card had no verb (Vendors, a closed PO) */}
                  {s.menu ? <span className={c.menu}>{s.menu}</span> : null}
                </div>
                {s.line ? <p className={c.line}>{s.line}</p> : null}
                {s.note ? <p className={c.note}>{s.note}</p> : null}
                {s.status ? <div className={c.status}>{s.status}</div> : null}
                {s.next || s.also ? (
                  <div className={c.foot}>
                    {s.next ? <Button appearance="text" onPress={s.next.run} isDisabled={s.busy} iconStart={s.nextIcon} data-testid={s.next.testId}>{s.next.label}</Button> : null}
                    {s.also ? <Button appearance="text" onPress={s.also.run} data-testid={s.also.testId}>{s.also.label}</Button> : null}
                  </div>
                ) : null}
              </li>
              </Fragment>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** The facts after a card's name, joined as the house writes them — "Shalini Menon · due 13 Oct · 14 days overdue" — the empty ones left out. */
export function cardLine(...parts: (ReactNode | null | undefined | false)[]): ReactNode {
  const xs = parts.filter((p): p is ReactNode => p !== null && p !== undefined && p !== false && p !== '')
  /* (round 19, ST-30 — REG-8336) each fact stays whole — it wraps to the next line before it breaks, the separator ends the line it follows: never "Germaine · 24 / Nov" */
  return xs.length ? xs.map((p, i) => <span key={i} className={c.fact}>{p}{i < xs.length - 1 ? ' · ' : ''}</span>) : null
}

/**
 * (the phone pass 2026-11-29 — REG-7334) A list's help on a phone reads its first sentence — the figures — and "More", which opens the rest in place
 * (the phone standard's rule 5: words before the content stay short, nothing deleted) — the house fold (`components/om/phone-fold.tsx`). Words that
 * aren't a plain string read whole. These cards are the phone's only (≤767), so the fold always applies.
 */
function HelpFold({ help }: { help: ReactNode }) {
  if (typeof help !== 'string') return <span className={plan.sectionHelp}>{help}</span>
  return <FoldText className={plan.sectionHelp} min={0} testId="finance-help" pressTestId="finance-help-more">{help}</FoldText>
}
