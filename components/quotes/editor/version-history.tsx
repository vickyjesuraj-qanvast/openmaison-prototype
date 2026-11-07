'use client'

import { quoteStatusLabel } from '@/lib/quotes/status-words'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Drawer, DrawerRule } from '@/components/om/drawer'
import { useSnackbar } from '@/components/om/snackbar'
import { displayDate, displayTime } from '@/lib/format'
import { money2, type NamedDiscount } from '@/lib/quotes/math'
import { changeSummary, revName, snapshotState, summaryText, totalWords, versionPhrase, versionState, versionTitle, type ChangeSummary } from '@/lib/quotes/diff'
import { figureWords } from '@/lib/quotes/grade-figures'   // (UAT round 2026-11-01, wave C — item 1) both grades' totals
import { copyText } from '@/lib/clipboard'
import type { QuotePayment, QuoteVersion } from '@/lib/db/schema'
import type { Member, QuoteItem } from '@/lib/db/schema'
import { Tooltip } from '@/components/om/tooltip'
import { approvalWords } from '@/lib/quotes/approval-route'   // (UAT round 2026-11-01, item 7)
import styles from './version-history.module.css'

/**
 * (REG-565) ⋯ › Version History: the quote's versions, newest first — the current one on top, then every kept version with
 * when it was kept, by whom, what it was and its amount, and Open (the read-only preview at `?version=n`). Revise sits in the
 * drawer's head for a quote past Draft: it keeps this version and starts the next.
 * (S44F — NB-02 (b) · (c), 1.0 `urbanhomedemo` 479480a5e) Under every version past the first, what changed from the one before it in plain
 * words — each line's move, the schedule, the total before → after, the lines untouched — with Copy; and Compare, the version against an
 * earlier one in Preview.
 */
export function VersionHistoryDrawer({ open, onClose, current, versions, sent = null, members, canRevise, reviseHint, onRevise, onOpen, changes, canBringBack = false, onBringBack, live = null, hideRevise = false, onCompare, r = false, keyed = false }: {
  /** (UAT round 2026-11-01, wave A — item 5, his answer c) the quote names its versions R1, R2 … (its number carries the studio's mark) */
  r?: boolean
  /** (item 5) the template prints a revision's words in its key ("Revision numbers") — a kept version's note is the next one's reason there */
  keyed?: boolean
  open: boolean
  /** (REG-595) What changed since the last kept version — added · removed · changed. */
  changes?: { added: number; removed: number; changed: number } | null
  onClose: () => void
  current: { version: number; status: string; amountMinor: number; updatedAt: number
    /** (UAT round 2026-11-01, wave C — item 1) the quote's offer, its client's pick and its second total — the current row prints both totals
        while the client chooses, and its "what changed" names each grade */
    gradesJson?: string | null; gradePick?: number | null; amount2Minor?: number | null; kind?: string | null }
  versions: QuoteVersion[]
  /** (Yash's designs 2026-11-05, B16 — his INV-189) the current version as it first went to the client — "Version 1 · sent", until Revise keeps it */
  sent?: QuoteVersion | null
  members: Member[]
  canRevise: boolean
  /** (Cut 9 2026-11-07 — G1) a member reading the quote only to answer it: the versions to read, no Revise and no Bring back */
  hideRevise?: boolean
  reviseHint: string
  onRevise: () => void
  onOpen: (version: number) => void
  /** (REG-625, parity Q-25) A Draft takes a kept version back; a quote the client has is revised first. */
  canBringBack?: boolean
  onBringBack?: (version: number) => void
  /** (S44F — NB-02 (b)) the quote as the editor holds it now — the current version's "what changed" (null while the drawer is shut) */
  live?: { items: QuoteItem[]; payments: QuotePayment[]; pricing: { totalMinor: number; additionalDiscountMode: string; additionalDiscountValue: number; gstEnabled: boolean; discounts: NamedDiscount[] } } | null
  /** (S44F — NB-02 (c)) Compare: the version against the one before it, in Preview */
  onCompare?: (version: number) => void
}) {
  const snackbar = useSnackbar()
  const [shown, setShown] = useState<number | null>(null)   // the version whose changes are open
  const who = (id: string | null) => members.find((m) => m.id === id)?.name ?? 'the studio'
  const snapshot = (v: QuoteVersion): { status: string; amountMinor: number; approval: string | null; figure: string } => {
    try {
      const j = JSON.parse(v.snapshotJson) as { quote?: { status?: string; amountMinor?: number; kind?: string; approvedAt?: unknown; approvedBy?: string | null; submittedBy?: string | null; approverId?: string | null; /* (wave C — item 1) */ gradesJson?: string | null; gradePick?: number | null; amount2Minor?: number | null } }
      /* (UAT round 2026-11-01, item 7 — 618's "Log the verifier's name") who approved the kept version, and a self-approval said as such */
      const approval = j.quote ? approvalWords({ status: j.quote.status ?? '', approvedAt: j.quote.approvedAt, approvedBy: j.quote.approvedBy ?? null, submittedBy: j.quote.submittedBy ?? null, approverId: j.quote.approverId ?? null }, (id) => who(id), j.quote.kind === 'variation' ? 'project' : 'lead') : null
      const amountMinor = j.quote?.amountMinor ?? 0
      /* (UAT round 2026-11-01, wave C — item 1) a kept version that offered two grades, its client not yet choosing: both totals, as it went */
      const figure = figureWords({ gradesJson: j.quote?.gradesJson ?? null, gradePick: j.quote?.gradePick ?? null, kind: j.quote?.kind ?? null, amountMinor, amount2Minor: j.quote?.amount2Minor ?? null }, money2)
      return { status: j.quote?.status ?? '', amountMinor, approval, figure }
    } catch { return { status: '', amountMinor: 0, approval: null, figure: money2(0) } }
  }
  /* (S44F — NB-02 (b)) each version against the one before it — the kept ones from their snapshots, the current one from the editor */
  const summaries = useMemo(() => {
    const out = new Map<number, ChangeSummary>()
    if (!open) return out
    const states = new Map(versions.flatMap((v) => { const st = snapshotState(v.version, v.snapshotJson); return st ? [[v.version, st] as const] : [] }))
    if (live) states.set(current.version, versionState(current.version, live.items, live.payments, { ...live.pricing, ...(current.gradesJson !== undefined ? { gradesJson: current.gradesJson, gradePick: current.gradePick ?? null } : {}) }))   // (wave C — item 1) the offer, when the editor says it
    for (const [v, st] of states) { const prev = states.get(v - 1); if (prev) out.set(v, changeSummary(prev, st)) }
    return out
  }, [open, versions, live, current.version, current.gradesJson, current.gradePick])
  const vT = (v: number) => versionTitle(v, r), vP = (v: number) => versionPhrase(v, r)   // (item 5) R1 / version 2
  const copy = (s: ChangeSummary) => { void copyText(summaryText(s, { r })).then(() => snackbar({ message: `What changed in ${vP(s.to)} copied` }), () => snackbar({ message: 'Couldn’t copy — please try again' })) }
  /* what changed, under a version — the row's full width: a line with the count and the total (the current version's count is the line above
     it, REG-595), the words on demand, Copy and Compare */
  const changed = (v: number, current = false) => {
    const s = summaries.get(v)
    if (!s) return null
    const n = s.lines.length
    const isOpen = shown === v
    const total = s.grades ? totalWords(s, 'total') : s.totalBefore !== s.totalAfter ? `total ${money2(s.totalBefore)} → ${money2(s.totalAfter)}` : 'total unchanged'   // (wave C — item 1) each grade's, where both offered two
    const untouched = s.untouched ? ` · ${s.untouched} ${s.untouched === 1 ? 'line' : 'lines'} untouched` : ''
    return (
      <span className={styles.changes} data-testid={`version-changes-${v}`}>
        <span className={styles.meta}>{current ? `${total.replace(/^t/, 'T')}${untouched}` : `${n ? `${n} ${n === 1 ? 'change' : 'changes'} from ${vP(s.from)}` : `No line changed from ${vP(s.from)}`} · ${total}${untouched}`}</span>
        {isOpen && n ? <ul className={styles.changeList} aria-label={`What changed in ${vP(v)}`} data-testid={`version-change-list-${v}`}>{s.lines.map((l, i) => <li key={i}>{l}</li>)}</ul> : null}
        <span className={styles.changeActions}>
          {n ? <Button appearance="text" onPress={() => setShown(isOpen ? null : v)} aria-expanded={isOpen}>{isOpen ? 'Hide what changed' : 'What changed'}</Button> : null}
          <Button appearance="text" iconStart={<Icon name="content_copy" size={18} />} onPress={() => copy(s)} data-testid={`version-copy-${v}`}>Copy</Button>
          {onCompare ? <Tooltip label={`See ${vP(v)} against ${vP(v - 1)}, the changes marked`}><span><Button appearance="text" onPress={() => onCompare(v)} data-testid={`version-compare-${v}`}>Compare</Button></span></Tooltip> : null}
        </span>
      </span>
    )
  }
  return (
    <Drawer open={open} onClose={onClose} title="Version history" label="Version history"
            footer={<Button variant="secondary" appearance="outlined" onPress={onClose}>Close</Button>}>
      <div className={styles.body} data-testid="version-history">
        {hideRevise ? null : <><div className={styles.head}>
          <p className={styles.help}>Revise keeps the quote as sent and starts the next version under the same number. A kept version opens read-only.</p>
          <Button iconStart={<Icon name="history" size={20} />} onPress={onRevise} isDisabled={!canRevise}>Revise — start {vP(current.version + 1)}</Button>
          {!canRevise ? <span className={styles.hint}>{reviseHint}</span> : null}
        </div>
        <DrawerRule /></>}
        <ol className={styles.list} aria-label="Versions">
          <li className={styles.row} data-current="" data-changes={summaries.has(current.version) || undefined}>
            <span className={styles.dot} aria-hidden />
            <span className={styles.text}>
              <span className={styles.title} data-testid="version-title">{vT(current.version)} <span className={styles.tag}>current</span></span>
              <span className={styles.meta}>{quoteStatusLabel(current.status)} · {figureWords({ ...current, amountMinor: current.amountMinor }, money2)} · saved {displayDate(new Date(current.updatedAt))}</span>   {/* (wave C — item 1) both totals while the client chooses */}
              {changes && versions.length ? <span className={styles.meta}>Since {vP(current.version - 1)}: {changes.added} added · {changes.removed} removed · {changes.changed} changed — the print shows them struck through and marked</span> : null}
            </span>
            {changed(current.version, true)}
          </li>
          {/* (B16) what the client got: the current version as it first went to them — Open reads it as it went (`?version=n`); Revise keeps the
              version itself later, and the list shows that one row for it */}
          {sent ? (() => {
            const snap = snapshot(sent)
            return (
              <li key={sent.id} className={styles.row} data-testid="version-sent">
                <span className={styles.dot} aria-hidden />
                <span className={styles.text}>
                  <span className={styles.title} data-testid="version-title">{vT(sent.version)} <span className={styles.tag}>sent</span></span>
                  <span className={styles.meta}>{quoteStatusLabel(snap.status)} · {snap.figure}</span>
                  <span className={styles.meta} data-testid="version-sent-help">Kept on {displayDate(sent.createdAt)} by {who(sent.createdBy)} when it went to the client</span>
                </span>
                <span className={styles.actions}>
                  <Button appearance="text" onPress={() => onOpen(sent.version)} data-testid="version-sent-open">Open</Button>
                </span>
              </li>
            )
          })() : null}
          {versions.map((v) => {
            const snap = snapshot(v)
            return (
              <li key={v.id} className={styles.row} data-changes={summaries.has(v.version) || undefined}>
                <span className={styles.dot} aria-hidden />
                <span className={styles.text}>
                  <span className={styles.title} data-testid="version-title">{vT(v.version)}</span>
                  <span className={styles.meta}>{quoteStatusLabel(snap.status)} · {snap.figure} · kept {displayDate(v.createdAt)} {displayTime(v.createdAt)} by {who(v.createdBy)}</span>
                  {v.note ? <span className={styles.meta} data-testid="version-request">{keyed ? `Prints beside ${revName(v.version + 1, r)}` : 'Client’s request'}: {v.note}</span> : null}   {/* (UX audit Q10) Revise's own field · (item 5) under Revision numbers it is the next version's line in the key (invented copy) */}
                  {snap.approval ? <span className={styles.meta} data-testid="version-approval">{snap.approval}</span> : null}   {/* (UAT round 2026-11-01, item 7) */}
                </span>
                <span className={styles.actions}>
                  <Button appearance="text" onPress={() => onOpen(v.version)}>Open</Button>
                  {onBringBack ? (
                    <Tooltip label={canBringBack ? `Put ${vP(v.version)}’s lines back into the draft` : 'Revise first — only a draft takes a version back'}>
                      <span><Button appearance="text" isDisabled={!canBringBack} onPress={() => onBringBack(v.version)}>Bring back</Button></span>
                    </Tooltip>
                  ) : null}
                </span>
                {changed(v.version)}
              </li>
            )
          })}
        </ol>
      </div>
    </Drawer>
  )
}
