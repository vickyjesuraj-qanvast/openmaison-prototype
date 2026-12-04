'use client'

import { Fragment, useRef, useState, type MouseEvent, type RefObject } from 'react'
import { Tag } from '@/components/ds'
import { Avatar } from '@/components/om/avatar'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { PortalMenu } from '@/components/om/portal-menu'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { canReturnLead, projectHoldsDelete } from '@/lib/leads/stage-policy'
import { highlightMatch, highlightPhone } from '@/components/leads/highlight'
import type { LeadRow } from '@/lib/leads/queries'
import { StageChip } from './stage-chip'   // (Vicky's fixes 2026-11-26, F3 · F4) the one stage chip
import { daysSince, displayDateNear, isOverdue, moneyCard, phoneDisplay, phoneLocal } from '@/lib/format'
import { agoWords } from '@/lib/leads/row-text'
import { cardLines, parked, waHref } from './lead-card-words'
import { useLongPress } from '@/components/leads/quotes/use-long-press'   // (UAT round 2026-11-02 — row 458) hold to select, the Quotes / Tasks cards' way
import styles from './lead-cards.module.css'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import type { ListDivider } from '@/lib/listing-divider'   // (round 9 2026-11-24 — lane PL, P17)
import { sourceWords } from '@/lib/studios/partner-words'   // (round 18 lane F, REG-7980) the source in a non-partner studio's words

export type LeadCardsProps = {
  rows: LeadRow[]
  now: number
  query: string
  /** The lead whose stage menu is open — its button turns the chevron up. */
  openStageId: string | null
  /** (Leads on the move, P-05 · A-01) Leads nobody has opened or clicked yet — the tablet row's band and a New tag on the card. */
  unseenIds?: Set<string>
  /** First interaction with an unseen lead's card clears its mark (the table's `onRowSeen`). */
  onSeen?: (row: LeadRow) => void
  onOpen: (row: LeadRow) => void
  onStageClick: (row: LeadRow, anchor: HTMLElement) => void
  onTaskClick: (row: LeadRow, anchor: HTMLElement) => void
  onAssignClick: (row: LeadRow, anchor: HTMLElement) => void
  /** (UAT round 2026-11-02 — row 458) The listing's selection on a phone: a hold selects a card (no checkbox to aim at — the Quotes and Tasks
   *  cards' way, C-03), and once anything is selected a tap toggles; the bulk bar (Assign · Put on hold · Mark as lost · Export · Delete) acts on
   *  them. Absent: no selection. */
  selected?: Set<string>
  onToggleSelect?: (row: LeadRow) => void
  /** (round 9 2026-11-24 — lane PL, P17) The quiet line before the closed leads ("Won, on hold and lost · 31") — the table's divider, on the cards. */
  divider?: ListDivider | null
  /** (the phone pass 2026-11-29 — B2, REG-7262) The card's ⋮: the desk row's hover Edit, its Copy phone number and its ⋮ (Open project ·
   *  Return to Qanvast · Delete), moved onto the card so a phone loses none of them. Absent: no ⋮ (the card as it was). */
  menu?: LeadCardMenu
}

/** What the desk row offers beyond the card's own controls (components/leads/table.tsx RowMenu + the hover Edit + Copy phone number). */
export type LeadCardMenu = {
  canDelete: boolean
  onEdit: (row: LeadRow) => void
  onCopyPhone: (row: LeadRow) => void
  onDelete: (row: LeadRow) => void
  onReturn: (row: LeadRow) => void
  /** absent for Marketing (no project is theirs — the table's rule) */
  onOpenProject?: (row: LeadRow) => void
}

/**
 * Lead Listing · mobile (1082:23305, REG-299): the table becomes a column of "Card / Desktop / Leads" (1082:25585)
 * at ≤767 — the workspace swaps this in for the table AND the kanban there. One card per lead, p16 / gap 12 /
 * r8 / level-1, four rows as mocked:
 *   head  — name heading/h4 (truncates) · age body/s · keyboard_arrow_right 20 Light — the whole row opens the lead
 *   info  — phone · S$budget · source, body/m secondary, wrapping on "·"
 *   task  — the first task in a bordered box with "· overdue" (the calm Leads follow-ups 2026-11-21 — it was the Overdue tag; "· late" until Overdue again 2026-11-25) and "+n" (the table's cell), or the "Add Task" link
 *   foot  — members left (avatars + the 24px person_add, or the "Assign" link) · the stage as an outlined button right
 * Every press hands the SAME anchors to the SAME popovers the table uses (stage menu, tasks, assign), so the stage
 * policy, Suggested tasks and the assign rules are one code path. Not mocked and therefore absent: the unseen band,
 * row selection / the bulk bar, and the row kebab (Edit / Delete / Return live on the lead's own page).
 *
 * (Leads on the move, L3 — P-05, his marks 2026-10-23: "keep the card; add Last and Next … the new mark … WhatsApp beside the number, three items on
 * the info line") The card says who to call now, in the canvas's anatomy:
 *   · a new, unseen lead wears the tablet's 4px primary band and a New tag beside its name (A-01 — supersedes REG-299's "no unseen band");
 *   · the info line is the canvas's three items again — the number (it dials) with WhatsApp beside it (A-05) · S$budget · source; the days in the
 *     stage moved to the lines below (A-04: four items wrapped after a dangling dot);
 *   · two 14 lines (lead-card-words.ts): Last — "Call · Callback requested · Mon" or "Not contacted yet" — and Next — the earliest follow-up's day
 *     and time, red once late, the task box under it naming it (A-03); a Lost card says "Lost 51 days ago · {reason}" (A-28); an On Hold card
 *     "Follow up on 12 Nov"; a parked lead's task says no "· overdue" (A-28);
 *   · the foot leads with the stage pill, the members after it (A-02: the Maison AI button floats over the foot's right end — the pill sat
 *     there and the button took its taps; the right end now holds no control).
 */
/** (REG-729) The card's stage (1082:25603 — h36, the chevron turning while its menu is open); it hands its own box to the stage menu as the anchor,
 *  as the table's cell does. (Vicky's pending calls 2026-11-25, R10-1 — "Chips on every list"; reverses the mock's pill of words and REG-729's
 *  ScopePill) the stage is the outlined DS Tag every list draws a state with — the table's chip, its tone and its words ("On hold", R10-6) — with
 *  the chevron after it; the press, the anchor, the 36 the foot is drawn on and the finger's 44 stay. */
/*  (Vicky's fixes 2026-11-26, F3 · F4 — round 12's "your call" 4 and 7) the house stage chip (stage-chip.tsx) with `wrap`: a studio's long stage takes
    the card's width and only past it a second line inside the chip — never "…". Exported for the Kanban's touch card, whose pill it is now
    (`anchorRef`: the card's ⋮ › Move stage… anchors the same menu on it; `testId`: the place's own handle). */
export function StagePill({ row, open, onStageClick, anchorRef, testId = 'lead-card-stage' }: { row: LeadRow; open: boolean; onStageClick: (row: LeadRow, anchor: HTMLElement) => void
  anchorRef?: RefObject<HTMLButtonElement | null>; testId?: string }) {
  const own = useRef<HTMLButtonElement>(null)
  const pill = anchorRef ?? own
  return (
    <button ref={pill} type="button" className={styles.stagePill} data-open={open || undefined} aria-haspopup="menu" aria-expanded={open} data-testid={testId}
            onClick={() => { if (pill.current) onStageClick(row, pill.current) }}>
      <StageChip stage={row.stage} wrap />
      <span className={styles.stageChev}><Icon name="keyboard_arrow_down" size={20} /></span>
    </button>
  )
}

export function LeadCards({ rows, now, query, openStageId, unseenIds, onSeen, onOpen, onStageClick, onTaskClick, onAssignClick, selected, onToggleSelect, divider = null, menu }: LeadCardsProps) {
  const selecting = !!selected && selected.size > 0
  return (
    <div className={styles.list}>
      {rows.map((row, i) => (
        <Fragment key={row.id}>
          {divider && divider.at === i ? <CardsDivider label={divider.label} /> : null}
          <LeadCard row={row} now={now} query={query} stageOpen={row.id === openStageId} unseen={!!unseenIds?.has(row.id)} onSeen={onSeen}
                    onOpen={onOpen} onStageClick={onStageClick} onTaskClick={onTaskClick} onAssignClick={onAssignClick}
                    selected={!!selected?.has(row.id)} selecting={selecting} onToggleSelect={onToggleSelect} menu={menu} />
        </Fragment>
      ))}
    </div>
  )
}

/** (round 9 2026-11-24 — lane PL, P16 · P17) The listings' divider on a phone's cards: the table's quiet words ("Won, on hold and lost · 31",
 *  "Completed · 3"), the head's caption on the canvas between the open cards and the closed ones. The Projects cards draw it too. */
/** (the consistency round 2026-11-25 — A3-35, REG-6353) A card's age, ONE rule for the lead card and the project card: words for a week ("today",
    "yesterday", "3 days ago"), then the day without this year's year ("13 Oct", "30 Dec ’25") — never "69 days ago", never this year's year. */
export const addedWords = (at: Date, now: number): string => (daysSince(at, now) <= 6 ? agoWords(at, now) : displayDateNear(at, now))

export function CardsDivider({ label }: { label: string }) {
  return <p className={styles.divider} data-testid="list-divider"><span data-testid="list-divider-label">{label}</span></p>
}

/** (the phone pass 2026-11-29 — B2, REG-7262; standard rule 2) The card's ⋮ at its top-right corner: a bare glyph in a 44 box (never a purple
    square), a bottom sheet headed by the lead's name. It holds what the desk row offers beyond the card — the hover Edit, Copy phone number, and
    the row's ⋮ (Open project · Return to Qanvast / Appeal the return · Delete), in the row's own words and rules; nothing new is said. */
function CardMenu({ row, menu }: { row: LeadRow; menu: LeadCardMenu }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLSpanElement>(null)
  const pick = (run: () => void) => () => { setOpen(false); run() }
  return (
    <span ref={anchor} className={styles.more}>
      <IconButton icon="more_vert" variant="bare" label={`More actions for ${row.name}`} aria-haspopup="menu" aria-expanded={open}
                  onClick={() => setOpen((o) => !o)} data-testid="lead-card-more" />
      <PortalMenu open={open} anchor={anchor} onClose={() => setOpen(false)} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={row.name}>
        <DropdownItem testId="lead-card-edit" onSelect={pick(() => menu.onEdit(row))}>Edit</DropdownItem>
        <DropdownItem testId="lead-card-copy" onSelect={pick(() => menu.onCopyPhone(row))}>Copy phone number</DropdownItem>
        {row.project && menu.onOpenProject ? <DropdownItem testId="lead-card-project" help={row.project.number} onSelect={pick(() => menu.onOpenProject?.(row))}>Open project</DropdownItem> : null}
        {canReturnLead(row) ? (
          <DropdownItem testId="lead-card-return" onSelect={pick(() => menu.onReturn(row))}>{row.returnStatus === 'rejected' ? 'Appeal the return' : 'Return to Qanvast'}</DropdownItem>
        ) : null}
        {menu.canDelete ? (
          <DropdownItem testId="lead-card-delete" tone="danger" disabled={!!row.project} title={row.project ? projectHoldsDelete(row.project.number) : undefined}
                        onSelect={pick(() => menu.onDelete(row))}>Delete</DropdownItem>
        ) : null}
      </PortalMenu>
    </span>
  )
}

function LeadCard({ row, now, query, stageOpen, unseen, onSeen, onOpen, onStageClick, onTaskClick, onAssignClick, selected, selecting, onToggleSelect, menu }: {
  row: LeadRow; now: number; query: string; stageOpen: boolean; unseen: boolean; onSeen?: (row: LeadRow) => void
  onOpen: (row: LeadRow) => void; onStageClick: (row: LeadRow, anchor: HTMLElement) => void; onTaskClick: (row: LeadRow, anchor: HTMLElement) => void
  onAssignClick: (row: LeadRow, anchor: HTMLElement) => void; selected: boolean; selecting: boolean; onToggleSelect?: (row: LeadRow) => void
  menu?: LeadCardMenu
}) {
  const first = row.tasks[0]
  const overdue = !parked(row) && row.tasks.some((t) => isOverdue(t.dueAt, now))   // (A-28) a parked lead's follow-ups wait
  const extra = row.tasks.length - 1
  const wa = waHref(row.phone)
  const lines = cardLines(row, now)
  /* (UAT round 2026-11-02 — row 458) a hold selects; the click a hold ends with is the hold's own, wherever the finger was, and while anything
     is selected a tap on the card — its name, its number, its pill — toggles it instead of acting (the Tasks card's way, L4) */
  const hold = useLongPress(() => onToggleSelect?.(row), { enabled: !!onToggleSelect })
  const capture = (e: MouseEvent<HTMLElement>) => {
    const held = hold.swallowClick()
    if (!held && !(selecting && onToggleSelect)) return
    e.stopPropagation(); e.preventDefault()
    if (!held) onToggleSelect?.(row)
  }
  return (
    <article className={styles.card} data-unseen={unseen || undefined} data-lead-card={row.id} data-selected={selected || undefined}
             onPointerDownCapture={unseen ? () => onSeen?.(row) : undefined}
             {...(onToggleSelect ? { ...hold.handlers, onClickCapture: capture, onContextMenu: (e: MouseEvent<HTMLElement>) => e.preventDefault() } : {})}>
      {unseen ? <span className={styles.band} aria-hidden /> : null}
      {/* (REG-344, 1082:25586 "CellDataGroup") The name row and the info line are ONE block 4px apart, not two
          children of the card's 12px rhythm — the mock's 48-tall group above the task row. */}
      <div className={styles.identity}>
      {/* (the phone pass 2026-11-29 — B2, REG-7261 · 7262; standard rule 2) ONE head line on every card: the name (it ellipsises) · its age and
          the chevron (the head is the lead's door) · the card's ⋮ at the corner. The Not opened tag no longer sits beside the name on one card and
          under it on the next: it takes a fixed line of its own under the head, on every new card alike. */}
      <div className={styles.headRow}>
      <button type="button" className={styles.head} onClick={() => onOpen(row)}>
        <span className={styles.nameRow}>
          <span className={styles.name}>{highlightMatch(row.name, query)}</span>
        </span>
        <span className={styles.meta}>
          {/* The mock's "1d ago": the lead's age — (the calm UI build — 2-35, W-067) named and in words, "Added 2 days ago", as the kanban's Updated */}
          <span><span className={styles.added}>Added </span>{addedWords(row.createdAt, now)}</span>   {/* (REG-6353) the shared rule */}
          <Icon name="keyboard_arrow_right" size={20} weight={300} className={styles.chev} />
        </span>
      </button>
      {menu ? <CardMenu row={row} menu={menu} /> : null}
      </div>
      {/* (the restore 2026-10-31 — R-33) the tag for a lead nobody opened (A-01), in today's word (the calm build's "Not opened") — (REG-7261) on its own line */}
      {unseen ? <span className={styles.tagLine} data-testid="lead-card-unseen"><Tag color="blue" appearance="outlined">Not opened</Tag></span> : null}
      <p className={styles.info}>
        {/* (UX audit L11) On a phone the number calls: the house's copy / WhatsApp live on the lead's page, a card's number dials. */}
        <span className={styles.telWrap}>
          <a className={styles.tel} href={`tel:${phoneDisplay(row.phone).replace(/\s/g, '')}`} aria-label={`Call ${row.name}, ${phoneLocal(row.phone)}`}>{highlightPhone(phoneLocal(row.phone), query)}</a>
          {/* (A-05) WhatsApp beside the number — the identity block's glyph (858:24788), its own 44 box, wa.me on the press */}
          {wa ? (
            <a className={styles.wa} href={wa} target="_blank" rel="noopener" aria-label={`WhatsApp ${row.name}`} data-testid="card-whatsapp">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/figma-assets/whatsapp-grey.svg" width={16} height={16} alt="" />
            </a>
          ) : null}
        </span>
        {/* (UX audit L8) no budget known: nothing — (round 19 · LD-21 · LD-20) not a "· — ·" inside the sentence, and the money in `moneyCard`'s words as the rows and tiles print it */}
        {row.budgetMinor > 0 ? <><span className={styles.dot} aria-hidden>·</span><span>{moneyCard(row.budgetMinor)}</span></> : null}
        <span className={styles.dot} aria-hidden>·</span>
        <span>{highlightMatch(sourceWords(row.source), query)}</span>
      </p>
      </div>
      {/* (A-03 · A-28) who to call now: Last · Next, or why and when a Lost lead was lost */}
      <dl className={styles.lines} data-testid="card-lines">
        {lines.map((l) => (
          <div key={l.label} className={styles.line} data-late={l.late || undefined} data-line={l.label.toLowerCase()}>
            <dt className={styles.lineLabel}>{l.label}</dt>
            <dd className={styles.lineText}>{l.text}{l.late ? <span className="visually-hidden"> — overdue</span> : null}</dd>
          </div>
        ))}
      </dl>
      {first ? (
        <button type="button" className={styles.taskBox} onClick={(e) => onTaskClick(row, e.currentTarget)}>
          <span className={styles.taskText}>{highlightMatch(first.title, query)}</span>
          {/* (the calm Leads follow-ups 2026-11-21) the table's words: "· overdue" in red words right after the title, no "Overdue" tag (lane L's L4,
              the to-do consistency round's K1); the grey "+n" at the box's end */}
          {/* (the consistency round 2026-11-25 — A3-35 · R11, REG-6355) said once: a Next line that already reads overdue in red keeps the word */}
          {overdue && !lines.some((l) => l.late) ? <span className={styles.late} data-testid="lead-task-late">· overdue</span> : null}
          {extra > 0 ? <span className={styles.taskMore}><Tag appearance="outlined">{`+${extra}`}</Tag></span> : null}
        </button>
      ) : (
        /* (the consistency round 2026-11-25 — R10, REG-6356) one name for the create: "New to-do" */
        <button type="button" className={styles.link} aria-label={`New ${wordsFor('todo').one} for ${row.name}`}
                onClick={(e) => onTaskClick(row, e.currentTarget)}>
          <Icon name="add" size={20} />
          {`New ${wordsFor('todo').one}`}
        </button>
      )}
      <hr className={styles.rule} />
      <div className={styles.foot}>
        <StagePill row={row} open={stageOpen} onStageClick={onStageClick} />
        <div className={styles.members}>
          {row.assignees.length === 0 ? (
            <button type="button" className={styles.link} onClick={(e) => onAssignClick(row, e.currentTarget)}>
              <Icon name="person_add" size={20} />
              Assign
            </button>
          ) : (
            <>
              {row.assignees.slice(0, 2).map((m) => (
                <Avatar key={m.id} name={m.name} color={m.color} size={24} />
              ))}
              {row.assignees.length > 2 ? <span className={styles.plusBox}>+{row.assignees.length - 2}</span> : null}
              <IconButton icon="person_add" variant="primary" label={`Assign members to ${row.name}`} size={24}
                          onClick={(e) => onAssignClick(row, e.currentTarget)} />   {/* (the calm UI build — 2-06) the grey person-plus */}
            </>
          )}
        </div>
      </div>
    </article>
  )
}
