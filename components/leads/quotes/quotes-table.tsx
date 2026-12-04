'use client'

import { ProTag } from '@/components/credits/pro-tag'
import { awaitsCountersign } from '@/lib/contracts/countersign'   // (UAT round 2026-11-01, rows 621 · 623)
import { usePlanLock } from '@/components/credits/credits-client'
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'   // (the calm lists 2026-11-21) the ⋮'s Open {first}’s lead
import { clientFirst } from '@/lib/leads/question-model'
import { Button, Checkbox, Tag } from '@/components/ds'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { PortalMenu } from '@/components/om/portal-menu'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { ACTIONS_TRAIL, gridTemplateFor, useColumnLayout, type TableColumn, type TableColumnDef } from '@/components/om/table-columns'
import { useColumnDrag } from '@/components/om/column-drag'
import { useOverflowX } from '@/components/om/use-overflow-x'
import { useRef } from 'react'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { MetaChip } from '@/components/om/meta-chip'
import { ApprovalMark, type ApprovalWho } from '@/components/om/approval-mark'   // (Round 19, ASK-C — REG-8000)
import { useSheetLayout } from '@/components/om/sheet'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import type { Member, Quote } from '@/lib/db/schema'
import { Avatar } from '@/components/om/avatar'
import { EMPTY, displayDate, displayDateLong, displayDateNear, displayDayNear, money, possessive } from '@/lib/format'
import { clientValidityPassed, headOrderWords, isQuoteOverdue, isQuoteSortKey, quoteStatuses, sentToClientOf, viewedSince, type QuoteHeadSort, type QuoteListRow, type QuoteSortKey, type QuoteStatus } from '@/lib/leads/quote-filters'
import { archivesInstead, reminderWarning, REVIEW_RULE, revertBlock, STATUS_BLOCK_META, statusBlock } from '@/lib/quotes/policy'
import { mayApprove } from '@/lib/quotes/approval-route'   // (UAT round 2026-11-01, item 7)
import { quoteStatusLabel, quoteStatusTone } from '@/lib/quotes/status-words'   // (the calm UI build 2026-10-27, T-01 · 4-04) the status set on screen · (R10-1) its tone
import type { QuoteApproval } from '@/lib/settings/types'
import { canRemind, cardChip, sinceWords } from './quote-card-words'
import { figureWords, gradeFigures } from '@/lib/quotes/grade-figures'
import { gradesOf } from '@/lib/quotes/grades'   // (UAT round 2026-11-01, wave C — item 1) both grades until the pick
import { useLongPress } from './use-long-press'
import type { LeadVariation } from '@/lib/leads/quotes'
import { variationLabel, variationTone } from '@/lib/projects/money'   // (Round 19, ASK-E) a variation order's state in the Money tab's words
import styles from './quotes-table.module.css'

/** Row kebab (910:36723): Preview and Share · Copy Link · Download as PDF · Print · Archive · Delete.
    (Quotes on the move, K4 — P-06) `remind`: the phone card's WhatsApp nudge for a quote the client holds; the host drafts it. */
export type QuoteRowAction = 'variation' | 'share' | 'copy' | 'pdf' | 'excel' | 'print' | 'xray' | 'contract' | 'archive' | 'delete' | 'remind'   /* (UX audit C6) contract · (UAT round 2026-11-01, row 612) excel */

export type QuotesTableProps = {
  /** (Round 19, ASK-E — REG-8073) the lead's variation orders: each is listed under the quote it changes — never a second quote, never counted */
  variations?: LeadVariation[]
  onOpenVariation?: (id: string) => void
  /** (Round 19, ASK-E) the viewer may start a variation order — the row's ⋮ offers *Variation order* on a signed or confirmed quote */
  startsVo?: boolean
  /** (Round 19, ASK-E) the client's name — the ⋮'s Variation order help says whose signature it changes */
  voClient?: string | null
  quotes: (QuoteListRow & { creator?: Member | null })[]
  /** (the bug-hunt 2026-11-21 — FX2's question 4) the list holds a quote that offers two grades — the Total column takes its two names
      (GRADED_TOTAL); the host says it for the whole list, so a filter never moves the columns. Omitted: read off the rows drawn. */
  graded?: boolean
  /** (pending modules S04) the head sort — every head but Title, Client and Creator orders its column (A→Z, Z→A, off) */
  sort?: QuoteHeadSort
  onSort?: (key: QuoteSortKey) => void
  /** Clock captured by the caller (purity rule) — overdue = not Signed + due before today. */
  now: number
  /** Settings › Leads › Quote approval — decides which statuses the row menu can offer. */
  approval: QuoteApproval
  /** (REG-624, parity §8.2 · E-104) Whether the viewer may mark a quote Approved — else the menu shows it "approvers only", as the editor's pill does. */
  canApprove?: boolean
  /** (UAT round 2026-11-01, item 7) the viewer's id — a quote sent to them for approval is theirs to mark Approved, as the editor's bar's */
  meId?: string | null
  /** (REG-625, parity Q-28) Whether the viewer may delete this quote — its creator, an Owner or an Admin; else the kebab's Delete waits. */
  canDelete?: (quote: Quote) => boolean
  selected: Set<string>
  onSelect: (ids: Set<string>) => void
  onStatus: (quote: Quote, status: QuoteStatus) => void
  onDue: (quote: Quote, anchor: HTMLElement) => void
  onView: (quote: Quote) => void
  onRowMenu: (quote: Quote, action: QuoteRowAction) => void
  /** Tools › Quotes (REG-422): the studio-wide list adds a Client column after Title — the lead the quote belongs to, linked. */
  clientOf?: (quote: QuoteListRow) => { name: string; /** (Cut 9 2026-11-07 — G1) absent for a lead this member can't open: the name alone */ href?: string } | null
  /** (the calm Quotes list 2026-11-21) The row whose follow-up date picker is open (the host's): its follow-up add stays in sight while the
      picker hangs from it, as the Leads listing's `openAssignId`. */
  openDueId?: string | null
  /** The visible columns in the user's order (useTableColumns, REG-454). */
  columns: readonly TableColumn[]
  /** A head dropped in a new place — the visible keys in their new order (useTableColumns.reorder). */
  onReorder: (keys: string[]) => void
}

/* Column order + head copy — exactly as the mock types it (910:36323, spec 01). Every head carries unfold_more 16.
   Approval Date is part of the approval lifecycle, so it is dropped with it (see `showApproval` below). */
/** The card's mocked tracks by head key (quotes-table.module.css) — the user's dragged widths replace them (REG-427). */
/** The table's columns (910:36323, spec 01): Title locked first; Client only where a caller names one (Tools › Quotes); Approval Date
    only with the approval lifecycle. The user's order, visibility and pins come from Column settings (REG-454). */
/* (Quotes on the move, K4 — P-11 · A-02 · A-03) `tabletHidden`: a touch tablet opens with Title · Client · Status · Total · Due — the amount and
   the actions on the first screen — and keeps the rest in Column settings (remembered per breakpoint, components/om/table-columns.ts). */
export const QUOTE_COLUMN_DEFS: readonly TableColumnDef[] = [
  { key: 'title', label: 'Title', track: 'minmax(317px, 1fr)', locked: true },
  /* (the studio knobs 2026-11-27, call 13 — REG-7050; reverses the calm lists' REG-5781) the Client column shows at rest again on Apps › Quotes, in
     its handoff place after the Title — the title heads each row for every studio. Its track is `TOOLS_TRACKS.client` there. */
  { key: 'client', label: 'Client', track: '180px' },
  { key: 'status', label: 'Status', track: '204px' },   /* (Vicky's pending calls 2026-11-25, R10-1) 200 → 204: the chip "WAITING FOR APPROVAL" (138) and its chevron (4 · 20) are 162 inside — */ /* (Cut 9 2026-11-07, f1 — REG-5370) the longest word whole: 16 · "Waiting for approval" and its chevron 157 · 24 — the old `minmax(128px, max-content)` stayed at 128 whenever the tracks ran past the frame (a 1440 page), so that word ran 45 over into the Creator's avatar */
  /* (Vicky's fixes 2026-11-26, F1 — "fewer default columns so they fit 1440") at a desk the list opens on Title · Status · Total · Follow up · Valid
     until — the quote, where it stands, its amount and its two days — so a lead's tab (a 1242 frame at 1440) and Apps › Quotes (1314) fit with no
     sideways scroll and no band at rest; Creator, Created, Sent to client, Updated and Approval date rest in Column settings (`deskHidden`), one
     press away. A phone's cards and a touch tablet's set are as before; a browser that saved its own set keeps it. */
  { key: 'creator', label: 'Creator', track: '160px', tabletHidden: true, deskHidden: true },   /* (REG-471) who created the quote — avatar + name, as the Tasks table's Creator */
  { key: 'total', label: 'Total', track: '120px' },
  { key: 'due', label: 'Follow up', track: '160px' },   /* (Dane UAT 5.13) the widest "Wed, 28 May ’26" uncut — was 120; (the calm UI build 2026-10-27, 4-13 · W-175) it is the follow-up date — "Due" is the payments' word; the key stays */
  { key: 'created', label: 'Created', track: '120px', tabletHidden: true, deskHidden: true },
  { key: 'sent', label: 'Sent to client', track: '168px', tabletHidden: true, deskHidden: true },   /* (UX audit Q5) the day it went to the client (client_sent_at), not to the approvers */
  { key: 'valid', label: 'Valid until', track: '160px', tabletHidden: true },   /* (UX audit Q5) the quote's Valid until — sortable, red once passed while the client holds it; (Dane UAT 5.13) 160 holds its day */
  { key: 'updated', label: 'Updated', track: '120px', tabletHidden: true, deskHidden: true },
  { key: 'approval', label: 'Approval date', track: '157px', tabletHidden: true, deskHidden: true },
]
/** Whether the Approval Date column exists at all — the lifecycle has it, or a quote was approved before the setting was switched off. */
export const quoteShowApproval = (quotes: readonly Pick<Quote, 'approvedAt'>[], approval: QuoteApproval) => quoteStatuses(approval).includes('Approved') || quotes.some((q) => q.approvedAt)
/** (the studio knobs 2026-11-27, call 13 — REG-7050 · 7052) Apps › Quotes (`withClient`): the title heads each row again and the Client column
    stands beside it, as at the 17 Nov handoff — the calm lists' client-first row (REG-5780) and its "Quote" head are gone for every studio (no
    studio asked for them). Round 13's rule holds — the default columns fit the 1314 frame at 1440 with no band at rest (REG-6661) — so the list
    takes its own tracks, each sized to its longest real value in both studios (measured: see `TOOLS_TRACKS`); a lead's tab keeps the mock's. */
/* Measured at 1440 in Demo Studio and Urban Home Design (2026-11-27): the longest client's name 103 ("Olivia Martinez") in its 16 · 24 cell — 164
   holds a name of 124; a day with its year ("Wed 28 Jan ’27", 105) in its 16 · 24 cell — 148 for Follow up and Valid until (the mock's 160 held the
   comma'd "Wed, 28 May ’26", gone since the calm Quotes list). The Title keeps the mock's 317 floor and takes what the frame has left:
   40 + 317 + 164 + 204 + 120 + 148 + 148 + the pair's 128 = 1269 of 1314 (a two-grade Total's 160: 1309). No column rests that the lead's tab shows. */
const TOOLS_TRACKS: Record<string, string> = { client: '164px', due: '148px', valid: '148px' }
/** (fix-G, kn-kc) Apps › Quotes rests Valid until below this window width with a mouse (the ghost leaves it out by the same media: `quotes-table.module.css` `ghostValidRest`). */
export const VALID_RESTS_BELOW = 1500
export const quoteColumnDefs = (withClient: boolean, withApproval: boolean): TableColumnDef[] => QUOTE_COLUMN_DEFS
  .filter((d) => (d.key !== 'client' || withClient) && (d.key !== 'approval' || withApproval))
  .map((d) => (withClient && TOOLS_TRACKS[d.key] ? { ...d, track: TOOLS_TRACKS[d.key]! } : d))
  /* (the sales demo 2026-12-02 — kn-kc, fix-G) The rebuilt demo's titles run to 336 ("Condo 2-bedder — kitchen, baths and wardrobes") and the Title's
     track is what the frame has left (322 at 1440, its 317 floor at 1280), so four of seven were cut. The lowest-priority column of the list rests
     below a window width with a mouse (`deskHiddenBelow`, round 14's rule — one tick in Column settings, a saved set wins, a touch tablet and a phone
     never read it): Valid until, which the row says again in its "Expired" mark and a quote's follow-up says in its own column. Its 148 go to the Title.
     Only Apps › Quotes (`withClient`) — a lead's tab keeps the mock's set. */
  .map((d) => (withClient && d.key === 'valid' ? { ...d, deskHiddenBelow: VALID_RESTS_BELOW } : d))
/** (Quotes on the move, K4 — P-11 · A-03) A touch tablet's tracks: Title from 180 (14 bold "Whole-home renovation" fits), the names and dates at
    their own widths, so Title · Client · Status · Total stand on a 768 frame's first screen with the ⋮ frozen beside them. Every track but the
    Title is a fixed width: a grid wider than its frame has no free space, so a `max-content` track would stay at its floor and its words would
    run under the next column. (Cut 9 2026-11-07, f1 — REG-5371) Status holds the longest word, "Waiting for approval", and its chevron whole — 168 held
    "Sent for Approval" and clipped the chevron off today's word — and the Title gives up the difference, so the amount stays on the first screen. */
const TABLET_TRACKS: Record<string, string> = { title: 'minmax(144px, 1fr)', client: '124px', status: '186px',   /* (Vicky's pending calls 2026-11-25, R10-1) the chip "WAITING FOR APPROVAL" (138), its gap and its chevron are 162: with the button's 8 + 8 of touch padding (handed back as margin) 178, and 184 left the button 176 — its last two clipped. 186 holds it whole; the Title gives the two back, so the 768 sum (594) and the Total's place on its first screen are kept (round 12's landing) */ creator: '140px', total: '100px', due: '120px', created: '100px', sent: '128px', valid: '140px', updated: '100px', approval: '128px' }   /* on 12/12 cell padding (the stylesheet's touch-tablet block): 40 + 144 + 124 + 186 + 100 = 594 = a 768 frame's 594 before the ⋮ — (the calm lists 2026-11-21) Follow up 140 → 120: its day reads as the desk's now ("Wed 28 May", 82 at 14), and the 20 go to the title, whose line under the client holds "… · Expired 24 Oct" whole at 1024 held sideways */
/** (the bug-hunt 2026-11-21 — FX2's question 4) A list holding a quote that offers two grades: at a desk the Total track holds each grade's name
    whole up to its 5em (60 at 12) beside a six-figure amount ("Standard S$70,863" cut to "St…" in the 120) — 160 (24 either side, 12 of it lent
    to the figures). One step, for the list; a list with no such quote keeps the mock's 120, and a longer name still ellipsises at its 5em.
    (REG-5894) A touch tablet keeps its 100: its tracks are counted to the pixel — 40 + 270 + 184 + 100 puts the amount beside the frozen ⋮ on a
    768 frame (Quotes on the move, P-11), and the 1fr title holds its line under the client whole at 1024 held sideways (the calm lists) — so a
    name cut there says itself in full on a tap (the name's `whenCut` tooltip), as a cut name at a desk does on hover. */
export const GRADED_TOTAL = { desk: '160px' } as const
/** (round 6 2026-11-22 — FX2's question 3, Vicky: "go with your recommendations") Under a finger where the title cell sits at its floor — a touch
    tablet held upright (768 · 820), and a phone held sideways, whose table is the tablet's — the row's mark (Expired · Link closed · To countersign)
    goes under the status in the Status cell, so the line under the title ("OM-10008 · Private") reads whole and Tools › Quotes keeps its title.
    A tablet held sideways and a desk keep the mark at the line's end (it reads whole there); a phone's card says it in its chip. */
const MARK_UNDER_STATUS = '(hover: none) and (min-width: 768px) and (max-width: 1024px) and (orientation: portrait), (hover: none) and (max-width: 1024px) and (orientation: landscape) and (max-height: 500px)'
/* (REG-468) No sort glyph where ordering means nothing — see the sort audit of 2026-09-16. */
const SORTABLE: Record<string, boolean> = { title: false, creator: false, client: false }   // (pending modules S04) Client is a name, as Contracts' Lead
const COL_CLASS: Record<string, string | undefined> = { title: styles.colTitle, client: styles.colClient, status: styles.colStatus, creator: styles.colCreator, total: styles.colTotal, due: styles.colDue, created: styles.colCreated, sent: styles.colSent, valid: styles.colValid, updated: styles.colUpdated, approval: styles.colApproval }

/* (REG-639) The row kebab opens through the body portal (PortalMenu flips on the viewport), so no count of its items is needed. */

/**
 * Lead Details › Quotes table (910:36322) — specs design-source/context/lead-quotes/01-listing-table.txt +
 * 02-rows-menus.txt. Head 56 · rows 64; columns 40 · 319 · 128 · 120 · 120 · 120 · 120 · 120 · 157 (Title fills).
 * Structure copied from components/leads/tasks/tasks-table.tsx: every icon-only control carries a Tooltip (REG-75); menus toggle on their own
 * trigger (REG-153). (pending modules S04) The heads sort their columns — Status · Total · Due · Created · Sent to client · Valid until ·
 * Updated · Approval Date, the Contracts table's way; Title, Client and Creator are names (REG-468).
 */
export function QuotesTable({ quotes, graded: listGraded, now, approval, canApprove = true, meId = null, canDelete, selected, onSelect, onStatus, onDue, onView, onRowMenu, clientOf, columns, onReorder, sort = null, onSort, openDueId = null, variations = [], onOpenVariation, startsVo = false, voClient = null }: QuotesTableProps) {
  /* (Round 19, ASK-E) each order under its quote; one whose quote is not on this list (archived) follows the last row */
  const voUnder = new Map<string, LeadVariation[]>()
  const voOrphans: LeadVariation[] = []
  for (const v of variations) { if (v.fromId && quotes.some((q) => q.id === v.fromId)) voUnder.set(v.fromId, [...(voUnder.get(v.fromId) ?? []), v]); else voOrphans.push(v) }
  const [menuRow, setMenuRow] = useState<string | null>(null)
  const [statusRow, setStatusRow] = useState<string | null>(null)
  const statuses = quoteStatuses(approval)
  /* The head list follows the studio's lifecycle like the status menu does (REG-214): a studio that does not review
     quotes internally has no approval date to show, and the column headed one for every row. A quote approved before
     the setting was switched off keeps its date visible — the same courtesy the row menu pays a retired status. */
  const showApproval = quoteShowApproval(quotes, approval)
  const colWidths = useColumnWidths('lead-quotes')
  /* (Quotes on the move, K4 — P-06 · P-11) The touch layouts: ≤767 the rows are cards (the whole card a press, a hold selects); a touch tablet
     keeps the table with the row's ⋮ as a frozen cell at the right (the trail track, 48) and View dropped — the title opens (A-02). The server
     renders the desk; the CSS decides the first paint, these only what a press does and how wide the trail is. */
  const phone = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the phone's cards are a ≤767 stylesheet; held sideways the table is the tablet's
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !phone
  const markUnder = useMediaQuery(MARK_UNDER_STATUS) && !phone   // (round 6 2026-11-22) the row's mark under its status
  /* (P-11 · A-03) …and the tracks tighten there — the mock's 317 Title floor alone took half a 768 frame, so the amount sat off the first screen:
     Title from 180, the dates at their day's width; a dragged width still wins (REG-427). The desk keeps the mock's tracks. */
  /* (the bug-hunt 2026-11-21 — FX2's question 4) a quote offering two grades widens the Total column to its two names (GRADED_TOTAL) */
  const graded = useMemo(() => listGraded ?? quotes.some((q) => !!gradeFigures(q)), [listGraded, quotes])
  const tabletColumns = useMemo(() => {
    const touched = touchTablet ? columns.map((c) => ({ ...c, track: TABLET_TRACKS[c.key] ?? c.track })) : columns
    return graded && !touchTablet ? touched.map((c) => (c.key === 'total' ? { ...c, track: GRADED_TOTAL.desk } : c)) : touched   // (REG-5894) a touch tablet keeps its 100
  }, [columns, touchTablet, graded])
  const tracks = gridTemplateFor(tabletColumns, colWidths, '40px', touchTablet ? ACTIONS_TRAIL.kebab : ACTIONS_TRAIL.pair)   // (the restore 2026-10-31, R-196) the hover View + ⋮ again on the desk (910:36644); a touch tablet keeps the ⋮ alone
  const headRow = useRef<HTMLDivElement>(null)
  const L0 = useColumnLayout(columns, headRow, { leading: 40 })
  const D = useColumnDrag(columns, onReorder)   /* drag a head to reorder (REG-462) */
  const L = { ...L0, style: (key: string) => ({ ...L0.style(key), ...D.style(key) }) }   /* (REG-614) every cell rides the drag's transform, so the whole column travels — the Items grid's rule (REG-572) */
  const [frame, overflowing] = useOverflowX()   // REG-430: the card scrolls sideways only once its tracks run past it

  /* (Cut 9 2026-11-07 — G1, 1.0's `9dd03a16d`) a quote listed only because it waits on this member's answer takes no bulk action */
  const selectable = quotes.filter((q) => !q.reviewOnly)
  const allSelected = selectable.length > 0 && selectable.every((q) => selected.has(q.id))
  const toggleAll = () => onSelect(allSelected ? new Set() : new Set(selectable.map((q) => q.id)))
  const toggleOne = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id); else next.add(id)
    onSelect(next)
  }

  return (
    <div ref={frame} className={styles.frame} data-overflow={overflowing || undefined}>
    {/* (the calm Quotes list 2026-11-21) `data-selecting`: while anything is selected every row's tick box shows with a mouse (quotes-table.module.css) */}
    <div className={styles.card} role="table" data-drag-root="" aria-label="Quotes" data-kb-list="quote" data-cols="lead-quotes" data-select-mode={phone && selected.size > 0 ? '' : undefined} data-selecting={selected.size > 0 || undefined} style={{ '--tracks': tracks } as React.CSSProperties}>
      {/* Head row — selection head = a real select-all checkbox (check_box_outline_blank 24/Light in the mock). */}
      <div ref={headRow} className={styles.head} role="row">
        <div className={`${styles.hCell} ${styles.colSel} ${styles.pin}`} role="columnheader" data-col="sel" data-kb-select-all data-pin-edge={L.edge('sel') || undefined} style={L.style('sel')}>
          {/* (the consistency round 2026-11-25, REG-6340) the box in the table core's resting wrapper — it waits for the head's pointer */}
          <span className={styles.headSelBox}><Checkbox isSelected={allSelected} isIndeterminate={!allSelected && quotes.some((q) => selected.has(q.id))} isDisabled={quotes.length === 0} onChange={toggleAll} aria-label="Select all quotes" /></span>
        </div>
        {/* (P-11) the ⋮ column's head on a touch tablet — frozen right with the rows' cell, so the column reads as one */}
        {touchTablet ? <div className={`${styles.hCell} ${styles.hActions}`} role="columnheader" aria-label="Actions" data-col="actions" data-testid="quotes-actions-head" /> : null}
        {columns.map((c) => {
          const sorted = sort?.key === c.key ? sort : null
          return (
          <div key={c.key} className={`${styles.hCell} ${COL_CLASS[c.key] ?? ''} ${c.pinned ? styles.pin : ''}`} role="columnheader" data-col={c.key} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)} {...D.head(c.key)}
               aria-sort={sorted ? (sorted.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
            {SORTABLE[c.key] === false || !isQuoteSortKey(c.key) || !onSort ? (
              <span className={styles.hLabel}>{c.label}</span>
            ) : (
              /* (pending modules S04) the head sorts its column — A→Z, Z→A, off (the Contracts table's model, S03); (UX audit Q5) Valid until's first
                 press is soonest first, as it was */
              <button type="button" className={styles.hSort} data-sorted={sorted ? '' : undefined} onClick={() => onSort(c.key as QuoteSortKey)}
                      aria-label={sorted ? `${c.label} — sorted ${headOrderWords(sorted.key, sorted.dir)}; press to ${sorted.dir === 'asc' ? 'reverse' : 'stop sorting'}` : `Sort by ${c.label}`}>
                <span className={styles.hLabel}>{c.label}</span>
                {/* (the calm Quotes list 2026-11-21) with a mouse the arrow waits for the head's hover — the sorted column keeps its own (quotes-table.module.css) */}
                <Icon name={sorted ? (sorted.dir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'} size={16} className={styles.sortGlyph} />
              </button>
            )}
            <ColumnResizer table="lead-quotes" column={c.key} label={c.label} min={c.key === 'title' ? 120 : 72} />
          </div>
          )
        })}
      </div>

      {quotes.map((quote) => (
        <Fragment key={quote.id}>
        <QuoteRowView L={L}
          approvalWho={quote.status === 'Sent for Approval' ? (mayApprove({ id: meId, approver: canApprove }, quote) ? 'you' : quote.approverName ?? null) : null}
          variationDoor={startsVo && (quote.status === 'Signed' || quote.status === 'Confirmed') ? { help: `A change to what ${clientFirst(voClient) || 'the client'} ${quote.status === 'Signed' ? 'signed' : 'confirmed'}; ${clientFirst(voClient) || 'the client'} approves just the change on its link.` } : null}
          quote={quote}
          now={now}
          selected={selected.has(quote.id)}
          onToggleSelect={() => toggleOne(quote.id)}
          statuses={statuses}
          lockApproved={approval === 'required' && !mayApprove({ id: meId, approver: canApprove }, quote)}   /* (item 7) the member it was sent to may */
          approval={approval} canApprove={canApprove}
          deletable={canDelete ? canDelete(quote) : true}
          showApproval={showApproval}
          statusOpen={statusRow === quote.id}
          onStatusToggle={() => setStatusRow((s) => (s === quote.id ? null : quote.id))}
          onStatusClose={() => setStatusRow(null)}
          menuOpen={menuRow === quote.id}
          onMenuToggle={() => setMenuRow((m) => (m === quote.id ? null : quote.id))}
          onMenuClose={() => setMenuRow(null)}
          onStatus={onStatus} onDue={onDue} onView={onView} onRowMenu={onRowMenu}
          dueOpen={openDueId === quote.id}
          client={clientOf ? clientOf(quote) : null}
          phone={phone} touch={phone || touchTablet} selectMode={phone && selected.size > 0} markUnder={markUnder}
        />
        {(voUnder.get(quote.id) ?? []).map((v) => <VariationLine key={v.id} v={v} onOpen={onOpenVariation} />)}
        </Fragment>
      ))}
      {voOrphans.map((v) => <VariationLine key={v.id} v={v} onOpen={onOpenVariation} />)}
    </div>
    </div>
  )
}

/* ---------------------------------------------------------------------------------------------- */

/**
 * (Round 19, ASK-E — REG-8073, Dyel's ask) A variation order listed under the quote it changes — "VO-1 · a change to OM-10010 · +S$ 1,134 · With client".
 * One quiet line across the table's tracks (the table core's divider): never a second quote, so no checkbox, no counts, no tools — it opens its editor.
 * *(invented copy)*
 */
function VariationLine({ v, onOpen }: { v: LeadVariation; onOpen?: (id: string) => void }) {
  const change = `${v.amountMinor < 0 ? '−' : '+'}S$ ${money(Math.abs(v.amountMinor))}`
  const declined = v.declinedAt ? 1 : null
  return (
    <div className={styles.voLine} role="row" data-testid="quote-variation-row" data-vo-id={v.id} data-vo-from={v.fromId ?? undefined}>
      <span className={styles.voInner} role="cell">
        <button type="button" className={styles.voOpen} onClick={() => onOpen?.(v.id)} data-testid="quote-variation-open">
          <b>{v.number}</b>{v.fromNumber ? <> · a change to {v.fromNumber}</> : null} · {change}
        </button>
        <Tag appearance="outlined" color={variationTone({ status: v.status, declinedAt: declined })} className={styles.statusTag}>{variationLabel({ status: v.status, declinedAt: declined })}</Tag>
      </span>
    </div>
  )
}

function QuoteRowView({
  variationDoor = null, approvalWho = null,
  quote, now, selected, onToggleSelect, statuses, lockApproved, approval, canApprove, deletable, showApproval,
  statusOpen, onStatusToggle, onStatusClose,
  menuOpen, onMenuToggle, onMenuClose,
  onStatus, onDue, onView, onRowMenu, client, L, phone, touch, selectMode, dueOpen, markUnder,
}: {
  quote: QuoteListRow & { creator?: Member | null }
  now: number
  client: { name: string; href?: string } | null
  /** (Quotes on the move, K4 — P-06) ≤767: the row is a card — the whole card a press, a hold selects, the ⋮ the phone's seven rows. */
  phone: boolean
  /** A finger drives the table (a phone or a touch tablet): Open leads the row's menu, since the title is the only other way in. */
  touch: boolean
  /** Something is selected on the phone: a press on a card toggles it instead of opening. */
  selectMode: boolean
  approval: QuoteApproval
  canApprove: boolean
  selected: boolean
  onToggleSelect: () => void
  statuses: readonly QuoteStatus[]
  /** (REG-624) Approved is an approver's word: shown, not pickable, as the editor's pill shows it. */
  lockApproved: boolean
  deletable: boolean
  showApproval: boolean
  statusOpen: boolean
  onStatusToggle: () => void
  onStatusClose: () => void
  menuOpen: boolean
  onMenuToggle: (trigger: HTMLElement) => void
  onMenuClose: () => void
  onStatus: (quote: Quote, status: QuoteStatus) => void
  onDue: (quote: Quote, anchor: HTMLElement) => void
  onView: (quote: Quote) => void
  onRowMenu: (quote: Quote, action: QuoteRowAction) => void
  /** (the calm Quotes list 2026-11-21) this row's follow-up date picker is open */
  dueOpen: boolean
  /** (round 6 2026-11-22) under a finger held upright (or a phone held sideways) the row's mark sits under its status, not at the title line's end */
  markUnder: boolean
  L: ReturnType<typeof useColumnLayout>
  /** (Round 19, ASK-E) the ⋮'s *Variation order* row, with its help line — a signed or confirmed quote the viewer may start one from */
  variationDoor?: { help: string } | null
  /** (Round 19, ASK-C) who a waiting quote waits on, for the mark: `'you'` when the viewer can approve it, else the approver's name, else null */
  approvalWho?: ApprovalWho
}) {
  const overdue = isQuoteOverdue(quote, now)
  const xrayLocked = usePlanLock('quote_xray').locked   // (pending modules S19) Quote X-Ray is Pro
  const pick = (action: QuoteRowAction) => () => { onMenuClose(); onRowMenu(quote, action) }
  /* (REG-639) The row menu goes through the body portal: an inline menu was clipped by the card's sideways scroller — on a
     one-row table neither side had room, and the eighth item (Compare with another quote) made it worse. */
  const kebab = useRef<HTMLSpanElement>(null)
  const statusAnchor = useRef<HTMLSpanElement>(null)
  const pickStatus = (status: QuoteStatus) => () => { onStatusClose(); onStatus(quote, status) }
  /* (Vicky's pending calls 2026-11-25, R10-1) the status's chip — the plain review read and the status button draw the same one */
  /* (Round 19, ASK-C — REG-8078) waiting for approval is the house's mark: "Waiting for you" for whoever can approve it, else the approver's name — the stored status and its filter stay */
  const waiting = quote.status === 'Sent for Approval'
  const statusChip = waiting ? <ApprovalMark who={approvalWho ?? null} className={styles.statusTag} /> : <Tag appearance="outlined" color={quoteStatusTone(quote.status)} className={styles.statusTag}>{quoteStatusLabel(quote.status)}</Tag>
  /* (the calm lists 2026-11-21; kept by the studio knobs 2026-11-27, call 13) the way to the lead in the row's ⋮ too — it stays when a member rests
     the Client column, and it is the phone card's only door: the client link's own address (the lead's Quotes tab, back to the list) — only where that link was a link, a lead this member opens (Cut 9 G1) */
  const router = useRouter()
  const leadHref = client?.href ?? null
  const openLead = leadHref ? <DropdownItem onSelect={() => { onMenuClose(); router.push(leadHref) }} testId="quote-open-lead">{`Open ${possessive(clientFirst(client?.name))} lead`}</DropdownItem> : null
  /* (Quotes on the move, K4 — P-06 · A-05 · A-20) The card: a press anywhere that is not a control opens the quote (or, once something is
     selected, toggles this card); a hold selects it. The chip and its "since" are the card's own words (quote-card-words.ts). */
  const reviewOnly = !!quote.reviewOnly   // (Cut 9 2026-11-07 — G1) it opens to read; nothing else on the row moves it
  const hold = useLongPress(onToggleSelect, { enabled: phone && !reviewOnly })
  const cardPress = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!phone || hold.swallowClick()) return
    if ((e.target as HTMLElement).closest('button, a, input, [role="menu"], [role="dialog"]')) return
    if (selectMode && !reviewOnly) onToggleSelect(); else onView(quote)
  }
  /* (REG-7822, a bug fix) the name is the card's own press, as the Contracts card's is: it opens — or toggles while selecting, never after a
     hold. It opened while selecting, and REG-7819's 44 press reaches 10 over line 2, so a press there opened the quote mid-selection. */
  const namePress = () => { if (hold.swallowClick()) return; if (selectMode && !reviewOnly) onToggleSelect(); else onView(quote) }
  const chip = cardChip(quote, now)
  const since = sinceWords(quote, now)
  /* (the calm Quotes list 2026-11-21) At a desk the dates as people say them — this year's without its year ("5 Oct", "Wed 28 May"), another
     year's with it (`displayDateNear` · `displayDayNear`, lib/format.ts). (the calm lists 2026-11-21) …and on a touch tablet's table too, so its
     title's "Expired 24 Oct" stands whole at 1024 held sideways; a phone's card says its dates in its own chip and "since" words. */
  const day = (d: Date) => displayDateNear(d, now)
  const dayLong = (d: Date) => displayDayNear(d, now)
  /* (the bug-hunt 2026-11-21, R2-7) where the client's name heads a phone's card (Apps › Quotes), its press opens the QUOTE: its spoken name says
     which — the visible name first, then the quote's title and number (a client with two quotes has two cards); the tick box says the same */
  const rowName = client ? `${client.name} — ${quote.title}, ${quote.number}` : null
  /* (the studio knobs 2026-11-27, call 13 — keeps R2-7's rule) the desk's open press is the title now, and a studio's titles repeat ("Whole-home
     renovation" on every row): its spoken name starts with the visible title, then the number and the client, so each row's press says which */
  const openName = client ? `${quote.title}, ${quote.number} — ${client.name}` : null
  /* The row's marks, said once: at the end of the line under the title, or (round 6 2026-11-22, `markUnder`) under the status in its cell.
     (REG-625, parity Q-29) Out with the client past its Valid until: marked, never blocked — (the calm Quotes list 2026-11-21) "Expired 24 Oct",
     this year's without its year; the tooltip keeps the full date. (UAT round 2026-11-01, rows 514 · 515) another quote on the lead was confirmed
     or signed since this one went out: its link is closed until it is sent again. (rows 621 · 623) the client said yes first — it waits for the
     studio's countersign. (P-06) On a phone's card the chip says each. */
  const marks: { key: string; node: ReactNode }[] = []
  if (clientValidityPassed(quote, now)) marks.push({ key: 'expired', node: <Tooltip label={`Valid until ${displayDate(quote.validUntil!)} has passed. Change Valid until if the price still stands.`}><span className={styles.expired} data-testid="validity-passed" tabIndex={0}>Expired {day(quote.validUntil!)}</span></Tooltip> })
  if (quote.linkClosed) marks.push({ key: 'closed', node: <Tooltip label={`${quote.linkClosed.number} was ${quote.linkClosed.word} — this quote’s client link is closed. Send it again to open it.`}><span className={styles.closedMark} data-testid="link-closed" tabIndex={0}>Link closed</span></Tooltip> })
  if (awaitsCountersign(quote)) marks.push({ key: 'countersign', node: <Tooltip label="The client signed first — open the quote to countersign it and send the signed copy"><span className={styles.closedMark} data-testid="to-countersign" tabIndex={0}>To countersign</span></Tooltip> })
  const marksUnder = markUnder && marks.length > 0

  return (
    /* (the calm Quotes list 2026-11-21) `data-picking`: one of the row's pickers is open — the status menu, the ⋮, the follow-up date picker —
       so its tools stay in sight while the pointer is away in it (the Leads listing's rule, components/leads/table.tsx) */
    <div className={styles.row} role="row" data-kb-row data-kb-id={quote.id} data-selected={selected ? '' : undefined} data-picking={statusOpen || menuOpen || dueOpen || undefined}
         onClick={phone ? cardPress : undefined} onContextMenu={phone ? (e) => e.preventDefault() : undefined} {...(phone ? hold.handlers : {})}>
      {/* Selection cell 40: checkbox 24/Light secondary → check_box 24 primary when selected. */}
      <div className={`${styles.cell} ${styles.colSel} ${styles.pin}`} role="cell" data-col="sel" data-kb-select data-pin-edge={L.edge('sel') || undefined} style={L.style('sel')}>
        {/* (the consistency round 2026-11-25, REG-6340) the box in the table core's resting wrapper — it waits for the row's pointer */}
        <span className={styles.selBox}>{reviewOnly ? <Tooltip label={REVIEW_RULE}><span data-testid="quote-select-rest"><Checkbox isSelected={false} isDisabled aria-label={`${quote.title} — ${REVIEW_RULE}`} /></span></Tooltip> : <Checkbox isSelected={selected} onChange={onToggleSelect} aria-label={`Select ${rowName ?? quote.title}`} />}</span>
      </div>

      {/* Title cell "Cell / Two line" (V g4): Name 14/Bold + "OM-10001 · Private" 12/Regular secondary (H g8). */}
      <div className={`${styles.cell} ${styles.colTitle} ${L.pinned('title') ? styles.pin : ''}`} role="cell" data-col="title" data-pin-edge={L.edge('title') || undefined} style={L.style('title')}>
        <div className={styles.titleData}>
          {/* (P-06 · A-01) The card's first line: the client's name leads (the title where the list is one lead's) — the press that opens; drawn ≤767 only */}
          <button type="button" className={styles.cardName} onClick={namePress} aria-label={rowName ?? undefined} data-testid="quote-card-name">{client ? client.name : quote.title}</button>
          {/* (the studio knobs 2026-11-27, call 13 — REG-7050) the title heads the row on every list again, as at the handoff — the press that opens the
              quote; Apps › Quotes says the client in its own column beside it. The calm lists' handles stay: `quote-row-title` is the title where
              the list names clients, `quote-row-client` the client's cell. */}
          <button type="button" className={styles.title} onClick={() => onView(quote)} aria-label={openName ?? undefined} data-kb-open data-testid={client ? 'quote-row-title' : undefined}>{quote.title}</button>
          <span className={styles.sub}>
            <span>{quote.number}</span>
            {/* (the restore 2026-10-31, R-198 — the calm UI build's 4-15 had left a hover-only lock on a private quote) the mock's word under the number
                again (910:36324), Shared or Private on every row; the lock beside it would say it twice and went */}
            <span className={styles.desk}>·</span>
            <span className={styles.desk} data-testid={quote.visibility === 'Private' ? 'quote-private' : undefined}>{quote.visibility}</span>
            {/* the row's marks (Expired · Link closed · To countersign) at the line's end — (round 6 2026-11-22) under the status instead where `markUnder` */}
            {marksUnder ? null : marks.map((m) => <Fragment key={m.key}><span className={styles.desk}>·</span>{m.node}</Fragment>)}
            {/* (P-06) the card's second line ends with the title, since its first line is the client's name — ≤767 only */}
            {client ? <><span className={styles.subTitle}>·</span><span className={styles.subTitle}>{quote.title}</span></> : null}
          </span>
        </div>
      </div>
      {client ? (
        /* (REG-422) Client: the lead's name, a link to its Quotes tab. */
        <div className={`${styles.cell} ${styles.colClient} ${L.pinned('client') ? styles.pin : ''}`} role="cell" data-col="client" data-testid="quote-row-client" data-pin-edge={L.edge('client') || undefined} style={L.style('client')}>
          {/* (the calm Quotes list 2026-11-21) with a mouse the name in ink, underlined on the row's hover — the same press opens the lead (quotes-table.module.css) */}
          {client.href ? <Link href={client.href} className={styles.clientLink}>{client.name}</Link> : <span data-testid="quote-client-plain">{client.name}</span>}
        </div>
      ) : null}

      {/* Status cell: "Draft" 14/Regular + keyboard_arrow_down 20 (H g4) → status menu 910:36673 (all five, current marked). */}
      <div className={`${styles.cell} ${styles.colStatus} ${L.pinned('status') ? styles.pin : ''}`} role="cell" data-col="status" data-pin-edge={L.edge('status') || undefined} data-marked={marksUnder || undefined} style={L.style('status')}>
        {/* (Quotes on the move, K4 — P-06 · A-07 · A-08, Q-04) ≤767 the card's third line: a READ-ONLY chip (a lock on it while private) and its
            "since" — opened · sent · expires · due — then the chevron that says the card opens. The status changes on the quote, or through the
            ⋮'s Change status (the same menu, below). Drawn ≤767 only; the desk keeps its status button. */}
        <span className={styles.cardStatus} data-testid="quote-card-status">
          {waiting && !chip.expired && chip.label === quoteStatusLabel(quote.status) ? <ApprovalMark who={approvalWho ?? null} className={styles.cardChip} /> : <MetaChip color={chip.color} icon={quote.visibility === 'Private' ? 'lock' : undefined} className={styles.cardChip}>{chip.label}</MetaChip>}
          {since.length ? (
            <span className={styles.since} data-testid="quote-card-since">
              {since.map((w, i) => <span key={i} className={styles.sinceWord} data-tone={w.tone} data-testid={w.text.startsWith('opened') ? 'quote-viewed-card' : undefined}>{i ? <span className={styles.sinceDot} aria-hidden>·</span> : null}{w.text}</span>)}
            </span>
          ) : null}
          <span className={styles.cardChev} aria-hidden><Icon name="keyboard_arrow_right" size={20} weight={300} /></span>
        </span>
        {/* (Vicky's pending calls 2026-11-25, R10-1 — "Chips on every list"; reverses the mock's plain words, 910:36324) the status as the outlined DS
            Tag every list draws a state with, in its tone (`quoteStatusTone`); the button, its chevron and the menu exactly as before */}
        {reviewOnly ? <span className={`${styles.statusWrap} ${styles.statusPlain}`} data-testid="quote-status-plain">{statusChip}</span> : <span className={styles.statusWrap} ref={statusAnchor}>
          <button
            type="button" className={styles.statusBtn}
            aria-haspopup="menu" aria-expanded={statusOpen}
            aria-label={`Status ${quoteStatusLabel(quote.status)} — change status`}
            onClick={onStatusToggle}
          >
            {statusChip}
            {/* (the calm Quotes list 2026-11-21) with a mouse the chevron waits for the pointer; the word stays and opens the same menu */}
            <span className={styles.chev} data-open={statusOpen || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>
          </button>
          {/* (sweep S1 · U-01) through the portal, as the kebab since REG-639: a short table's scroller can't clip it, a sticky layer can't cover it */}
          <PortalMenu open={statusOpen} anchor={statusAnchor} onClose={onStatusClose} align="left" width={MENU_WIDTH.wide} role="menu" sheetTitle="Change status">
            {/* (REG-728) The house row: the current status marked "current" at its end, as the stage menu marks the lead's stage (836:23422);
                a refused one greyed, "approvers only" in the same place. */}
            {/* The studio's lifecycle, not the full five: a studio that does not review quotes internally can never
                set "Sent for Approval" or "Approved" (Settings › Leads › Quote approval, user 2026-08-30). Same list the
                Overview widget draws its track from. A quote already holding a retired status still shows it above. */}
            {statuses.map((s) => {
              const isCurrent = s === quote.status
              const locked = lockApproved && s === 'Approved' && !isCurrent
              /* (UX audit Q3) the client's statuses wait for an approver's OK — the row says so, as "approvers only" does */
              const waits = !isCurrent && !locked && !!statusBlock({ target: s, current: quote.status, approval, approver: canApprove, waitsOn: quote.approverName })
              const back = isCurrent ? null : revertBlock({ target: s, current: quote.status, variation: quote.kind === 'variation' })   // (the sales demo 2026-11-30, Q4) what was agreed goes back through Revise — the row says so
              return (
                <DropdownItem key={s} disabled={locked || waits || !!back} title={back ?? undefined} meta={isCurrent ? 'current' : locked ? 'approvers only' : waits ? STATUS_BLOCK_META : undefined} onSelect={pickStatus(s)}>{quoteStatusLabel(s)}</DropdownItem>
              )
            })}
          </PortalMenu>
        </span>}
        {/* (round 6 2026-11-22 — FX2's question 3) under a finger held upright: the row's mark under its status, one a line (a quote past its Valid
            until whose link also closed says both) — so the line under the title reads whole */}
        {marksUnder ? <span className={styles.statusMarks} data-testid="quote-status-marks">{marks.map((m) => <Fragment key={m.key}>{m.node}</Fragment>)}</span> : null}
      </div>

      {/* Total: "S$70,000" — no space after S$ (910:36324). */}
      <div className={`${styles.cell} ${styles.colCreator} ${L.pinned('creator') ? styles.pin : ''}`} role="cell" data-col="creator" data-pin-edge={L.edge('creator') || undefined} style={L.style('creator')}>
        {quote.creator ? (
          <>
            <Avatar name={quote.creator.name} color={quote.creator.color} size={24} tooltip={false} />
            <span className={styles.creatorName}>{quote.creator.name}</span>
          </>
        ) : <span className={styles.creatorName}>—</span>}
      </div>
      <div className={`${styles.cell} ${styles.colTotal} ${L.pinned('total') ? styles.pin : ''}`} role="cell" data-col="total" data-pin-edge={L.edge('total') || undefined} style={L.style('total')}>{(() => {
        /* (UAT round 2026-11-01, wave C — item 1) while the client chooses between two grades: each grade's total by its name, one under the
           other — the column keeps its width; once chosen, the one figure as always */
        const figs = gradeFigures(quote)
        return figs ? (
          /* (Round 19, DOC-31 - REG-8102) "E1 S$68,176 / E0 S$70,863" named no noun: the pair says what it is in the house tooltip, in the studio's own word
             ("Two board grades - E1 and E0; the client picks"), and a name the column cuts is said there whole */
          <Tooltip label={`Two ${gradesOf(quote)?.noun ? `${gradesOf(quote)!.noun} ` : ''}grades — ${figs.map((f) => f.name).join(' and ')}; the client picks`}>
            <span className={styles.figures} data-testid="quote-grade-figures" aria-label={figureWords(quote, (m) => `S$${money(m)}`)}>
              {figs.map((f) => <span key={f.name} className={styles.figure} aria-hidden><span className={styles.figName}>{f.name}</span>{`S$${money(f.minor)}`}</span>)}
            </span>
          </Tooltip>
        ) : `S$${money(quote.amountMinor)}`
      })()}</div>

      {/* Due cell: calendar_add_on 24 primary outlined when empty; the date (underlined, red when overdue) otherwise — (Dane UAT 5.13) with its day. */}
      <div className={`${styles.cell} ${styles.colDue} ${L.pinned('due') ? styles.pin : ''}`} role="cell" data-col="due" data-pin-edge={L.edge('due') || undefined} style={L.style('due')}>
        {reviewOnly ? (quote.dueAt ? dayLong(quote.dueAt) : EMPTY) : quote.dueAt ? (
          /* (the calm Quotes list 2026-11-21) a set follow-up shows its date at rest, as before — at a desk "Wed 28 May" (this year's without its year) */
          <button type="button" className={styles.dueBtn} data-overdue={overdue || undefined}
                  aria-label={`Follow up ${displayDateLong(quote.dueAt)}${overdue ? ', overdue' : ''} — change the follow-up date`}
                  onClick={(e) => onDue(quote, e.currentTarget)}>
            {dayLong(quote.dueAt)}
          </button>
        ) : (
          /* (the restore 2026-10-31, R-197 — the calm UI build's 4-12 · 4-13 had shown it on hover only, and on no Confirmed / Signed quote) the
             mock's calendar_add_on at rest on every empty cell (910:36324) */
          /* (the pending calls build 2026-11-03 — card c02-r197) on a Confirmed or Signed quote the add stays, drawn in grey, and its tooltip says a
             reminder set now isn't closed by the quote (its follow-up closes on confirm / sign, lib/quotes/follow-up.ts) — the same picker, the same task */
          /* (the calm Quotes list 2026-11-21 — partly reverses R-197 at a desk) with a mouse the add waits for the pointer (the row's hover, its keyboard
             focus, its picker open — quotes-table.module.css `.dueAdd`); its place kept, so nothing moves. Under a finger it stays at rest. */
          /* (Round 19, DOC-17 — REG-8088) an empty value shows "—" at rest; the add takes its place under the pointer, a keyboard focus or its picker */
          <>
          <span className={styles.dueDash} aria-hidden data-testid="quote-due-empty">{EMPTY}</span>
          <Tooltip label={reminderWarning(quote.status) ?? 'Set a follow-up date'}>
            <IconButton icon="calendar_add_on" label={`Set a follow-up date for ${quote.title}`} size={24} variant={reminderWarning(quote.status) ? 'secondary' : 'primary'} className={styles.dueAdd}
                        data-settled={reminderWarning(quote.status) ? '' : undefined} onClick={(e) => onDue(quote, e.currentTarget)} />
          </Tooltip>
          </>
        )}
      </div>

      {/* Created · Sent · Updated · Approval Date — "17 Jul ’26" 14/Regular, "-" when empty (910:36324). */}
      <div className={`${styles.cell} ${styles.colCreated} ${L.pinned('created') ? styles.pin : ''}`} role="cell" data-col="created" data-pin-edge={L.edge('created') || undefined} style={L.style('created')}>{day(quote.createdAt)}</div>
      {/* (pending modules S04 — 1.0's view count; the contracts list's "Viewed {date}", REG-633) the client opened it on their link since it went out */}
      <div className={`${styles.cell} ${styles.colSent} ${L.pinned('sent') ? styles.pin : ''}`} role="cell" data-col="sent" data-pin-edge={L.edge('sent') || undefined} style={L.style('sent')}>{(() => {
        const d = sentToClientOf(quote), seen = viewedSince(quote)
        if (!seen) return d ? day(d) : EMPTY
        return <span className={styles.sentCell}><span>{d ? day(d) : EMPTY}</span><span className={styles.viewed} data-testid="quote-viewed">Viewed {day(seen)}</span></span>
      })()}</div>
      {/* (UX audit Q5) Valid until: the date, red once it has passed while the client holds the quote (the row's "Expired" mark says the same). */}
      <div className={`${styles.cell} ${styles.colValid} ${L.pinned('valid') ? styles.pin : ''}`} role="cell" data-col="valid" data-pin-edge={L.edge('valid') || undefined} style={L.style('valid')}>
        {quote.validUntil ? <span className={styles.validDate} data-passed={clientValidityPassed(quote, now) || undefined}>{dayLong(quote.validUntil)}</span> : '-'}
      </div>
      <div className={`${styles.cell} ${styles.colUpdated} ${L.pinned('updated') ? styles.pin : ''}`} role="cell" data-col="updated" data-pin-edge={L.edge('updated') || undefined} style={L.style('updated')}>{day(quote.updatedAt ?? quote.createdAt)}</div>
      {showApproval ? <div className={`${styles.cell} ${styles.colApproval} ${L.pinned('approval') ? styles.pin : ''}`} role="cell" data-col="approval" data-pin-edge={L.edge('approval') || undefined} style={L.style('approval')}>{quote.approvedAt ? day(quote.approvedAt) : '-'}</div> : null}

      {/* Row hover actions (910:36644 / 910:36709 "Hover button"): View + kebab, level-1 shadow, right 24 — tasks pattern with "View". */}
      <span className={styles.actions} data-open={menuOpen || undefined}>
        <span className={styles.actionsInner}>
        {/* (the restore 2026-10-31, R-196) the mock's hover View (910:36644) — under a finger the title and the ⋮'s Open answer instead */}
        <span className={styles.float}>
          <Button variant="primary" appearance="outlined" onPress={() => onView(quote)}>View</Button>
        </span>
        <span className={styles.menuWrap} ref={kebab}>
          <span className={styles.float}>
            <Tooltip label="More actions" disabled={menuOpen}>
              <IconButton icon="more_vert" label={`More actions for ${quote.title}`} variant="bare"
                          aria-haspopup="menu" aria-expanded={menuOpen} onClick={(e) => onMenuToggle(e.currentTarget)} />
            </Tooltip>
          </span>
          <PortalMenu open={menuOpen} anchor={kebab} onClose={onMenuClose} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={client ? `${client.name} · ${quote.number}` : quote.title}>
            {reviewOnly ? (
              /* (Cut 9 — G1) a member reading it only to answer it: it opens, and its paper */
              <>
                <DropdownItem onSelect={() => { onMenuClose(); onView(quote) }}>Open</DropdownItem>
                <DropdownItem onSelect={pick('share')}>Preview</DropdownItem>
              </>
            ) : phone ? (
              /* (Quotes on the move, K4 — P-06, Q-04) The phone's seven: Open · Copy link · Remind (a quote the client holds) · Preview · Change status › ·
                 Archive · Delete. PDF, Print, X-Ray and the contract live on the quote itself — one tap further, never lost. (UAT round 2026-11-01,
                 row 612) …and Download as PDF · Download as Excel join them: nine, the quote left shut. */
              <>
                <DropdownItem onSelect={() => { onMenuClose(); onView(quote) }}>Open</DropdownItem>
                {openLead}
                <DropdownItem onSelect={pick('copy')}>Copy link</DropdownItem>
                {canRemind(quote) ? <DropdownItem onSelect={pick('remind')} help="A WhatsApp nudge, drafted for you">Remind</DropdownItem> : null}
                <DropdownItem onSelect={pick('share')}>Preview</DropdownItem>
                {/* (UAT round 2026-11-01, row 612) the two downloads without opening the quote — the phone's cards too */}
                <DropdownItem onSelect={pick('pdf')}>Download as PDF</DropdownItem>
                <DropdownItem onSelect={pick('excel')}>Download as Excel</DropdownItem>
                <DropdownItem submenu onSelect={() => { onMenuClose(); onStatusToggle() }} meta={quoteStatusLabel(quote.status)}>Change status</DropdownItem>
                {variationDoor ? <DropdownItem onSelect={pick('variation')} help={variationDoor.help} testId="quote-menu-variation">Variation order</DropdownItem> : null}   {/* (Round 19, ASK-E — REG-8070) the phone's ⋮ sheet */}
                <DropdownItem onSelect={pick('archive')}>Archive</DropdownItem>
                {/* (Cut 8 2026-11-05 — c9) a confirmed or signed quote holds the client's agreement: Archive takes Delete's place */}
                {archivesInstead(quote) ? null : <DropdownItem tone="danger" disabled={!deletable} title={deletable ? undefined : 'creator, Owner or Admin'} onSelect={pick('delete')}>Delete</DropdownItem>}
              </>
            ) : (
              <>
                {/* (P-11 · A-02) the title opens; under a finger the menu's first row opens too */}
                {touch ? <DropdownItem onSelect={() => { onMenuClose(); onView(quote) }}>Open</DropdownItem> : null}
                {openLead}
                {/* 910:36723 — verbatim order. */}
                <DropdownItem onSelect={pick('share')}>Preview and share</DropdownItem>
                <DropdownItem onSelect={pick('copy')}>Copy link</DropdownItem>
                <DropdownItem onSelect={pick('pdf')}>Download as PDF</DropdownItem>
                <DropdownItem onSelect={pick('excel')}>Download as Excel</DropdownItem>   {/* (UAT round 2026-11-01, row 612) the Items sheet, the quote left shut */}
                <DropdownItem onSelect={pick('print')}>Print</DropdownItem>
                {/* (REG-639, X-Ray parity Q-12) the quote editor's kebab entry, on the row — and a phone's way into X-Ray from a lead */}
                <DropdownItem meta={xrayLocked ? <ProTag /> : undefined} onSelect={pick('xray')}>Compare with another quote</DropdownItem>   {/* (pending modules S19) Pro on Free */}
                {/* (UX audit C6) the quote editor kebab's "Create contract from this quote", on the row — the same picker, the same contract */}
                <DropdownItem onSelect={pick('contract')}>Create contract from this quote</DropdownItem>
                {variationDoor ? <DropdownItem onSelect={pick('variation')} help={variationDoor.help} testId="quote-menu-variation">Variation order</DropdownItem> : null}   {/* (Round 19, ASK-E — REG-8070) */}
                <DropdownItem onSelect={pick('archive')}>Archive</DropdownItem>
                {/* (sweep S1) the rule's own people — Admins may too. (REG-728) The row's own tone — a locked Delete reads disabled, not red — and
                    its reason in the row's reason line, under its words (the full rule was a native title, which never shows on touch). */}
                {archivesInstead(quote) ? null : <DropdownItem tone="danger" disabled={!deletable} title={deletable ? undefined : 'creator, Owner or Admin'} onSelect={pick('delete')}>Delete</DropdownItem>}   {/* (Cut 8 — c9) */}
              </>
            )}
          </PortalMenu>
        </span>
        </span>
      </span>
    </div>
  )
}
