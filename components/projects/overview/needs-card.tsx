'use client'

import { Fragment, useState, type ReactNode } from 'react'
import { Card, CardRule } from '@/components/leads/detail/card'
import { useSheetLayout } from '@/components/om/sheet'
import { moneyCard } from '@/lib/format'
import { ApprovalMark } from '@/components/om/approval-mark'
import { NEEDS_SHOWN, NEEDS_SHOWN_PHONE, holdSplit, type NeedAction, type NeedRow } from '@/lib/projects/needs-you'
import type { Hold } from '@/lib/projects/hold'
import { Row, RowMore, type PhoneFold, type RowButton } from './row'
import { backLabelOf } from './use-need-actions'
import { needIcon } from '@/lib/projects/need-icon'
import styles from '../project-overview.module.css'

/** (pending modules S22) A Needs you row's glyph by its kind and view — the Dashboard's rows draw the same one (lib/projects/need-icon.ts). */
export { needIcon }
const iconOf = (r: NeedRow) => needIcon(r.kind, r.tab)

export type NeedHandlers = {
  act: (a: NeedAction, el?: HTMLElement, row?: NeedRow) => void
  approve: (row: NeedRow) => void
  /** (simplify round 2, S-20 · P2 §6.7) Send back / Decline: the tab's own dialog here, or Money's send back on the record */
  sendBack: (row: NeedRow) => void
  busy: string | null
  /** An address with the way back here (REG-465). */
  link: (to: string) => string
}

/** An approval's words open its record to read before answering — the record itself, never the step its button runs (Money's `&do=approve`
    · `&send=1` stay with the button). */
const recordOf = (href: string) => href.replace(/&(?:do=[^&#]*|send=1)/g, '')

/** One Needs you row: its words open the record when it is an approval (read it before you approve), its buttons act — the inline approval
    first, then the row's second step: (simplify round 2) an approval's Send back / Decline, answered here (`h.sendBack`); else the row's own
    (Change · Remind · Open). */
export function NeedRowView({ r, h, red = r.tone === 'late', noVerb = false }: { r: NeedRow; h: NeedHandlers; /** (3-07) the card's one red row — the worst late one */ red?: boolean
  /** (the consistency round 2026-11-25) the row's own verb rests — the page's own door to it stands beside the card; its other steps stay in its ⋮ */
  noVerb?: boolean }) {
  const buttons: RowButton[] = []
  /* (the calm UI build 2026-10-27, 1-09 · 5-13) an approval's verb is "Approve" — one that also sends opens its send, which says so */
  if (r.inline) {
    buttons.push({ label: r.inline === 'review-handover' ? 'Review' : 'Approve', onPress: () => h.approve(r), busy: h.busy === r.key, testId: 'need-approve' })
  } else {
    buttons.push({ label: r.action.label, onPress: (el) => h.act(r.action, el, r), busy: h.busy === r.key, testId: 'need-action' })
  }
  /* (the restore 2026-10-31, R-110 · R-111 · R-112) the row's second step is a text button beside its verb again — an approval's Send back /
     Decline, the hold's Change, an overdue invoice's Remind on WhatsApp / Call {client}, a paid-says payment's See the bank's confirmation —
     as before the calm build (T-02 had put it in the row's ⋮) */
  const back = backLabelOf(r)
  const second = r.secondary
  if (back) buttons.push({ label: back, onPress: () => h.sendBack(r), busy: h.busy === r.key, testId: 'need-send-back' })   // the words open the record — its old "Open" is theirs
  else if (second && (second.href || second.run || r.kind === 'hold')) buttons.push({ label: second.label, onPress: (el) => h.act(second, el, r), testId: 'need-secondary' })
  /* (the pending calls build 2026-11-03, card c02-r114) one milestone, one row: the other row's step (a late Mark done, a late Start) is a text
     button after the row's own verbs — on a phone and an upright tablet it folds into the row's ⋮ with the rest (below) */
  for (const a of r.also ?? []) buttons.push({ label: a.label, onPress: (el) => h.act(a, el, r), testId: 'need-also' })
  /* (Projects on the move 2026-11-02, P-10 — PM-11; the Dashboard's rule, REG-3065) On a phone the row keeps ONE text verb — its own step, always
     first (Approve before Send back / Decline, Confirm before See the bank's confirmation, Pay before Open) — and its ⋮ holds the other, through
     the house Row's fold (PK1's `phoneFold`); held upright (P-08 gives it the width) the row folds the same way here. Each folded verb keeps its
     handle on its menu row and presses as it did. The layout — the words across, the amount at the title's end, the verb on a line of its own —
     is project-overview.module.css's. */
  /* (the calm project 2026-11-21, P6 — the Dashboard's rule, REG-3065, now at every width) a row keeps ONE verb, its own step, first; the others wait
     in its ⋮ — at a desk the ⋮ shows under the row's pointer or focus (project-overview.module.css), at rest under a finger. Was: the second verb
     beside the first at a desk (the restore 2026-10-31, R-110…R-112), folded only on a phone and held upright. */
  if (noVerb) buttons.shift()
  const fold: PhoneFold = { primary: 0, title: r.title, testId: 'need-more' }
  const folded = buttons.length >= 2
  const menu = folded ? (
    <RowMore items={buttons.slice(1).map((b) => ({ label: b.label, onPress: () => b.onPress(document.body), testId: b.testId, disabled: b.busy }))} label="More actions" title={r.title} testId="need-more" />
  ) : undefined
  return (
    <Row two icon={iconOf(r)} name={r.title} caption={r.tone === 'approve' && r.group === 'ok' ? <span className={styles.approvalLine}><ApprovalMark who="you" /><span>{r.meta}</span></span> : r.meta} meta={r.amountMinor ? moneyCard(r.amountMinor) : undefined}
         state={red ? 'alert' : undefined} tone={r.tone === 'approve' ? 'approve' : undefined}
         href={r.inline && r.action.href ? h.link(recordOf(r.action.href)) : undefined}
         actions={folded ? buttons.slice(0, 1) : buttons} menu={menu} phoneFold={fold} testId={`need-${r.kind}`} />
  )
}

/**
 * (the calm UI build 2026-10-27, 3-07 · 1-02 · T-01 · T-14) **Needs your attention** — the approvals' group "Approvals · n", red on the one
 * worst late row only, "You’re all caught up" when nothing waits, and Before work starts without its days. (the restore 2026-10-31, R-109 ·
 * R-114) six rows at a desk and four on a phone before "Show n more" again, and a late milestone's Mark done / a late start's Start rows of their own.
 * (simplify S-01 · S-20 · Q-03 · Q-14) NEEDS YOU — the Overview's first card: LEAD STAGES rows, each with its one text button, worst first in
 * Q-03's order; the first is also the header's filled button (S-02). It opens with **Needs your OK** (approve in the row); more than six fold
 * under "Show n more" — (simplify round 2, P1 §6.4) more than four on a phone, where the rest of the page waits under it. On hold, the hold row leads and everything the hold pauses rests under one quiet "Paused while on hold · n". While the
 * project is set up the card is **Before work starts** — what the Start step does not ask for, then Start — and "Setting up for n days" is its
 * head's meta, never a red row. Nothing waiting: "Nothing waits on you".
 */
export function NeedsCard({ rows, hold, settingUp, setupDays, h, shown: atRest, metaRight, draw, testId = 'needs', moreTestId = 'needs-more' }: { rows: NeedRow[]; hold: Hold | null; settingUp: boolean; setupDays: number | null; h: NeedHandlers
  /** (the consistency round 2026-11-25, A1-08 · A4-22 — additive) a row drawn by its host — Payments' rows press its own tables' controls; the
      card (title, count, Approvals, the one red row, Show n more, the hold's fold) stays this one */
  draw?: (r: NeedRow, red: boolean) => ReactNode
  /** the card's and its Show n more's handles (Payments keeps `money-needs` · `money-needs-more`) */
  testId?: string; moreTestId?: string
  /** (the project page 2026-11-24 — additive) how many rows show before "Show n more" — a tab's top shows three, as Payments' list does; the
      Overview's six (four on a phone) when not given */
  shown?: readonly [desk: number, phone: number]
  /** (the project page 2026-11-24 — additive) the card head's right words — Before work starts says how long the project has been set up */
  metaRight?: ReactNode }) {
  const [more, setMore] = useState(false)
  const [pausedOpen, setPausedOpen] = useState(false)
  const phone = useSheetLayout()
  const { kept, paused } = holdSplit(rows, hold)
  /* Before work starts: its set-up rows, then Start, then whatever else waits */
  const ordered = settingUp ? [...kept.filter((r) => r.kind === 'hold'), ...kept.filter((r) => r.group === 'setup'), ...kept.filter((r) => r.kind === 'start'),
    ...kept.filter((r) => r.group !== 'setup' && r.kind !== 'start' && r.kind !== 'hold')] : kept
  const limit = atRest ? atRest[phone ? 1 : 0] : phone ? NEEDS_SHOWN_PHONE : NEEDS_SHOWN
  /* (Round 19, PRJ-M2) the approvals never fold: every one shows; "Show n more" holds the rest */
  const shown = more ? ordered : ordered.filter((r, i) => r.group === 'ok' || i < limit)
  const hidden = ordered.length - shown.length
  const okCount = ordered.filter((r) => r.group === 'ok').length
  const firstOk = shown.findIndex((r) => r.group === 'ok')
  /* (3-07) red is for the one row most past its day and ours — the first late one in Q-03's order */
  const redKey = ordered.find((r) => r.tone === 'late')?.key ?? null
  void setupDays
  const lastOk = shown.length - 1 - [...shown].reverse().findIndex((r) => r.group === 'ok')
  return (
    <div data-card="needs">
      {/* (W-490) Before work starts keeps its name; how long it has been setting up is the brief's sentence, said once */}
      <Card title={settingUp ? 'Before work starts' : 'Needs your attention'} headGap={8} meta={ordered.length ? `· ${ordered.length}` : undefined} metaRight={metaRight} testId={testId}>
        <div className={styles.body}>
          {!ordered.length ? <p className={styles.line} data-testid="needs-empty">You’re all caught up</p> : (
            <div className={styles.group}>
              {shown.map((r, i) => (
                <Fragment key={r.key}>
                  {/* (the consistency round 2026-11-25, A3-39 · A4-29 · R6) the group's caption in ink — purple is for the action, the place and what's on */}
                  {i === firstOk && !settingUp ? <div className={styles.groupLabel} data-testid="needs-ok"><span className={styles.groupText}><span>Approvals</span><span>·</span><span>{okCount}</span></span></div> : null}
                  {draw ? draw(r, r.key === redKey) : <NeedRowView r={r} h={h} red={r.key === redKey} />}
                  {i === lastOk && firstOk >= 0 && i < shown.length - 1 && !settingUp ? <CardRule inset={0} /> : null}
                </Fragment>
              ))}
              {hidden > 0 || more ? (
                <Row icon={more ? 'keyboard_arrow_up' : 'expand_more'} name={more ? 'Show less' : `Show ${hidden} more`} onPress={() => setMore((m) => !m)} testId={moreTestId} toggle />
              ) : null}
            </div>
          )}
          {paused.length ? (
            <>
              <CardRule inset={0} />
              <div className={styles.group} data-testid="needs-paused">
                <Row icon={pausedOpen ? 'keyboard_arrow_up' : 'expand_more'} name={`Paused while on hold · ${paused.length}`} onPress={() => setPausedOpen((o) => !o)} testId="needs-paused-toggle" toggle />
                {pausedOpen ? paused.map((r) => (draw ? <Fragment key={r.key}>{draw(r, false)}</Fragment> : <NeedRowView key={r.key} r={r} h={h} red={false} />)) : null}
              </div>
            </>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
