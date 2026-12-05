'use client'

import { listsOpenOnOf } from '@/lib/menu/model'   // (the standard page 2026-11-25) the default row first

import { Icon } from '@/components/om/icon'
import { Dropdown, DropdownDivider, DropdownItem, DropdownLabel, MENU_WIDTH } from '@/components/leads/dropdown'
import { INACTIVE_STAGES, stageLabel, type Stage } from '@/lib/leads/enums'
import { useJourney } from '@/components/leads/journey-context'   // (lead stages 2026-11-04 — REG-5007) the studio's journey
import { ATTENTION_LABEL, WHOLE_LABEL, type AttentionScope, type WholeScope } from '@/lib/leads/filters'
import styles from './menus.module.css'

/** (UX audit L3) The to-do group, in the morning's order — (parity P-20, Q-07) "To do" on both listings now. */
/* (Dane's review 2026-12-04, for Vicky) …and at a desk it leads with "To call today" too, as the phone's group: `?scope=today` already narrowed the
   desk list and named the pill, with no row to see or pick it by */
const TO_DO: AttentionScope[] = ['today', 'overdue', 'unassigned', 'unseen', 'quiet', 'untouched']   // (round 19 · LD-M1) Untouched for 90 days moved here from Filters
/** (Leads on the move, L3 — P-05) A phone's group leads with "To call today" — the chip under the toolbar is the same scope. */
const TO_DO_PHONE: AttentionScope[] = ['today', 'overdue', 'unassigned', 'unseen', 'quiet', 'untouched']

/** The "All Leads (99)" pill menu — 1:1 from Dropdown Menu / Leads (780:93630, 200×433).
 *  (REG-728) On the house pieces: its rows are `DropdownItem` radios with the count as their meta (the current one in the Selected
 *  fill), its group titles `DropdownLabel`, and its rules `DropdownDivider` — whose 4px above and below are what make the mock's 433
 *  (the no-margin rule it had drew it 409 tall).
 *  (UX audit L3, extends REG-608) Morning triage where the eye already is: "Mine" under All Leads, then a to-do group — Overdue
 *  follow-ups · Unassigned · Unseen, the Filters modal's quick filters, each with its count — above the stages. One pick scopes the listing
 *  (a stage or one of these); the pill then names it. The menu is wider for "Overdue follow-ups" and its count (MENU_WIDTH.wide).
 *  (parity P-20, B-02 · Q-07) One menu order on both listings — the default · Mine · the to-do group · the stages under a label — and one
 *  name for the group, "To do" (the Projects menu's; its item keeps "Needs attention"); the phone sheet names the dimension, "Lead status"
 *  ("Project status" there). The pill counts the rows the list shows (workspace.tsx). */
export function StageFilterDropdown({
  open, onClose, counts, value, onSelect, onManage, attention, whole, phone = false, review, boardNote,
}: {
  /** (round 19 · LD-35) the Kanban holds All leads whatever the studio opens on — its columns are the stages: the All row says so */
  boardNote?: string
  /** (the calm Leads follow-ups 2026-11-21) the whole-list rows — (round 9 2026-11-24, P17) "All leads · n" first, the default of every view,
   *  then "Open leads · n" (it was the other way round while Open leads was the default); `value` is the one the list holds when no stage and no
   *  to-do scope is picked (the default when none was). Without it the menu opens on All leads alone, as before. */
  whole?: { value: WholeScope; open: number; onSelect: (key: WholeScope) => void }
  /** (the calm UI build 2026-10-27 — audit 2-16, W-600) the import queue, as a row of the group that needs the member; it opens the review
   *  sheet (not a scope). (Vicky 2026-10-29: brought back) the docked "Review imported leads · n" bar is back too — this row is the second way in */
  review?: { count: number; onOpen: () => void }
  /** (Leads on the move, P-05) the phone's sheet: To call today first in the To do group */
  phone?: boolean
  open: boolean
  onClose: () => void
  counts: Record<string, number> & { all: number }
  value: Stage | null
  onSelect: (stage: Stage | null) => void
  onManage: () => void
  /** (UX audit L3) Mine and the to-do group: each scope's count, the one picked, the pick. */
  attention?: { counts: Record<AttentionScope, number>; value: AttentionScope | null; onSelect: (key: AttentionScope) => void }
}) {
  const { stages: STAGES } = useJourney()   // (lead stages 2026-11-04) the studio's own stages, each its own row in journey order
  /* the count as text: a 0 is still printed */
  const item = (label: string, n: number, stage: Stage | null) => (
    <DropdownItem key={label} role="menuitemradio" checked={value === stage && !attention?.value} meta={String(n)}
                  onSelect={() => { onSelect(stage); onClose() }}>
      {label}
    </DropdownItem>
  )
  const scopeItem = (key: AttentionScope) => attention ? (
    <DropdownItem key={key} role="menuitemradio" checked={attention.value === key} meta={String(attention.counts[key])}
                  onSelect={() => { attention.onSelect(key); onClose() }}>
      {ATTENTION_LABEL[key]}
    </DropdownItem>
  ) : null
  /* (the calm Leads follow-ups) Open leads · All leads — checked while no stage and no to-do scope is picked, the one the list holds */
  const wholeItem = (key: WholeScope) => whole ? (
    <DropdownItem key={key} role="menuitemradio" checked={value === null && !attention?.value && whole.value === key} meta={String(key === 'open' ? whole.open : counts.all)}
                  onSelect={() => { whole.onSelect(key); onClose() }} help={key === 'all' ? boardNote : undefined}>
      {WHOLE_LABEL[key]}
    </DropdownItem>
  ) : null
  return (
    <Dropdown open={open} onClose={onClose} align="left" width={attention ? MENU_WIDTH.wide : MENU_WIDTH.standard} sheetTitle="Show">
      {whole ? (listsOpenOnOf() === 'open' ? <>{wholeItem('open')}{wholeItem('all')}</> : <>{wholeItem('all')}{wholeItem('open')}</>) : item('All leads', counts.all, null)}   {/* (round 9, P17) the default first: the way back (REG-5658) — (the standard page 2026-11-25) Open leads first on a studio whose listings open on them */}
      {scopeItem('mine')}
      {attention ? (
        <>
          <DropdownDivider />
          {/* (the calm UI build 2026-10-27 — T-01) what needs the member: "Needs your attention" (it read "To do") */}
          <DropdownLabel>Needs your attention</DropdownLabel>
          {(phone ? TO_DO_PHONE : TO_DO).map(scopeItem)}
          {/* (Dane's review 2026-12-04) "Review imported", one name with the header's button (was "To review") */}
          {review ? (
            <DropdownItem key="review" meta={String(review.count)} testId="leads-review-open" onSelect={() => { onClose(); review.onOpen() }}>Review imported</DropdownItem>
          ) : null}
        </>
      ) : null}
      <DropdownDivider />
      <DropdownLabel tone="green" dot>Active</DropdownLabel>
      {STAGES.map((s) => item(stageLabel(s), counts[s] ?? 0, s))}
      <DropdownDivider />
      <DropdownLabel tone="orange" dot>Inactive</DropdownLabel>
      {INACTIVE_STAGES.map((s) => item(stageLabel(s), counts[s] ?? 0, s))}
      <DropdownDivider />
      <button type="button" role="menuitem" className={`${styles.item} ${styles.link}`} onClick={() => { onClose(); onManage() }}>
        Manage stages
        <Icon name="keyboard_arrow_right" size={20} />
      </button>
    </Dropdown>
  )
}
