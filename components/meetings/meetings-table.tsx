'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { Button, Tag } from '@/components/ds'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { PortalMenu } from '@/components/om/portal-menu'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { ACTIONS_TRAIL, gridTemplateFor, useColumnLayout, type TableColumn, type TableColumnDef } from '@/components/om/table-columns'
import { useColumnDrag } from '@/components/om/column-drag'
import { useOverflowX } from '@/components/om/use-overflow-x'
import { Avatar } from '@/components/om/avatar'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { displayWhenNear } from '@/lib/format'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { useSheetLayout } from '@/components/om/sheet'
import { STANDING_TONE, standingOf, tierLabel } from '@/lib/meetings/model'
import type { MeetingRow, TeamMember } from '@/lib/meetings/queries'
import styles from './meetings-table.module.css'

/** What a row's ⋮ does. */
export type MeetingRowAction = 'open' | 'start' | 'edit' | 'invite' | 'write' | 'cancel' | 'delete'

/**
 * (pending modules S23) A meetings list on the listing's model (REG-430, the table core components/om/table-core.module.css): the meeting
 * frozen first and opening the meeting, the lead (Tools › Meeting Copilot only), when, where, who from the studio, where it stands and the
 * deal score; Open + ⋮ parked at the visible edge; Column settings (REG-454), head drag (REG-462), resizable heads (REG-427); the phone's cards
 * (REG-377). No mock draws it — the Contracts tab's twin (components/leads/contracts/contracts-table.tsx). *(invented copy: the column names
 * and the rows' second lines)*
 */
/* (Leads on the move, L4 — C-07) `tabletHidden`: a touch tablet opens with Meeting · When · Status (and the Lead on Meeting Copilot) and the ⋮ frozen
   at the right; Where, Members and Deal score wait in Column settings, remembered per breakpoint.
   (the calm UI build 2026-10-27, 2-20 · 3-14 · W-311 · W-508) "People" → "Members" (the studio's people, the app's one word). (the restore
   2026-10-31, R-68) Deal score is on again at a desk and on a phone's card, as before — the calm build had sent it to Column settings */
export const MEETING_COLUMN_DEFS: readonly TableColumnDef[] = [
  /* (Vicky's fixes 2026-11-26, F1 — "fewer default columns so they fit 1440") every column stays: the meeting's floor 300 → 220, Lead 180 → 150 and
     When 220 → 200 — each still above its longest value measured (161 · 142 · 195) — so Meeting Copilot fits its 1314 frame at 1440 (it ran 110
     past, its band at rest) and a lead's Meetings its 1242 (2 past); the meeting takes what the frame has left. Where keeps its 180 (an address
     already cuts there). */
  { key: 'title', label: 'Meeting', track: 'minmax(220px, 1fr)', locked: true },
  { key: 'lead', label: 'Lead', track: '150px' },
  { key: 'when', label: 'When', track: '200px' },
  { key: 'where', label: 'Where', track: '180px', tabletHidden: true },
  { key: 'people', label: 'Members', track: '120px', tabletHidden: true },
  { key: 'status', label: 'Status', track: '168px' },
  { key: 'score', label: 'Deal score', track: '128px', tabletHidden: true },
]
/** (L4, C-07) A touch tablet's tracks: the meeting from 200, its day at 200 — Meeting · When · Status and the ⋮ fit a 570 frame. */
const TABLET_TRACKS: Record<string, string> = { title: 'minmax(200px, 1fr)', lead: '150px', when: '200px', where: '150px', people: '104px', status: '160px', score: '112px' }
/** (the consistency round 2026-11-25 — A1-36) On a project the deal is won: Deal score (a lead's figure) rests in Column settings — one tick away —
    instead of opening as a column; a lead's Meetings and Meeting Copilot keep it. */
export const meetingColumnDefs = (withLead: boolean, onProject = false): TableColumnDef[] =>
  MEETING_COLUMN_DEFS.filter((d) => d.key !== 'lead' || withLead).map((d) => (onProject && d.key === 'score' ? { ...d, hidden: true } : onProject ? { ...d, track: PROJECT_TRACKS[d.key] ?? d.track } : withLead ? copilotDef(d) : d))
/** (the Projects polish 2026-11-26 — D2, "a table fits its frame, its tracks fit their longest value") On a project the deal score rests, so the
    meeting's fluid track held ~450 of empty room at 1440 while Where cut "SkyOasis @ Dawson, Queenstown" (195 in a 140 box) and Status cut "Its
    planned time has passed" (158 in 128): Where shares the room left (from 180, 0.7 of the meeting's share — the site address reads whole at 1440)
    and Status takes its longest line (158 + the cell's 40). Fits the frame at 1280 too (the meeting from 220). A lead's tab and Meeting Copilot keep
    round 13's tracks (their frames are full). */
const PROJECT_TRACKS: Record<string, string> = { where: 'minmax(180px, 0.7fr)', status: '200px' }
/** (round 15 2026-11-27, call 17 — Vicky's "as you recommend" on round 14's call 17) Meeting Copilot at a desk cut a long Where ("SkyOasis @ Dawson,
    …") and "Its planned time has …" at 1440 and ran 140 past its frame at 1280. Deal score rests there in Column settings (`deskHidden` — one tick
    brings it back; a phone's card keeps its deal score, a touch tablet keeps its own set) and its room goes to Where and Status: Status holds its
    longest line (158 + the cell's 40) and Where shares the room left at twice the meeting's share (from 200), so a site address reads whole — a
    Hangout's 81-letter place still ends in … with its tooltip. Below 1366 Members rests too (`deskHiddenBelow`, D2's next step): at 1280 Where
    otherwise gets 176 of the 235 the address needs. The meeting from 180 (its longest name 160). A lead's and a project's Meetings keep theirs. */
const COPILOT_TRACKS: Record<string, string> = { title: 'minmax(180px, 1fr)', where: 'minmax(200px, 2fr)', status: '200px' }
const copilotDef = (d: TableColumnDef): TableColumnDef => ({
  ...d, track: COPILOT_TRACKS[d.key] ?? d.track,
  ...(d.key === 'score' ? { deskHidden: true } : d.key === 'people' ? { deskHiddenBelow: 1366 } : {}),
})
const COL_CLASS: Record<string, string | undefined> = { title: styles.colTitle, lead: styles.colLead, when: styles.colWhen, where: styles.colWhere, people: styles.colPeople, status: styles.colStatus, score: styles.colScore }

/** The row's second line: how the meeting was recorded. (the calm UI build 2026-10-27, 2-20 · W-012) in a studio's words — "From the Met step",
    "From notes"; a project's meeting that came from its lead says so (3-14: "Met" is a lead's stage, not the project's). */
export function sourceLine(r: Pick<MeetingRow, 'fromLog' | 'source' | 'status' | 'notes'>, onProject = false): string | null {
  if (r.fromLog) return onProject ? 'From the lead, before the project began' : 'From the Met step'
  if (r.status === 'planned' || r.status === 'cancelled') return null
  if (r.status === 'live') return 'On now, with Meeting Copilot'
  return r.source === 'live' ? 'With Meeting Copilot' : r.source === 'recording' ? 'From a recording' : r.notes ? 'From notes' : null
}
/** Under the status: what waits, or how the client answered. (the calm UI build 2026-10-27, 2-20 · W-127) a held meeting's unsaved write-up is
    its "Summary not saved". (the restore 2026-10-31, R-70) a meeting that needs its notes says why again — its planned time has passed. */
export function waitsLine(r: MeetingRow, now: number): { text: string; late: boolean } | null {
  const s = standingOf({ ...r, startsAt: r.startsAt }, now)
  if (s.waits === 'save') return { text: 'Summary not saved', late: false }
  if (s.waits === 'write') return { text: 'Its planned time has passed', late: false }
  if (r.status === 'planned' && r.clientAnswer === 'yes') return { text: 'Client is coming', late: false }
  if (r.status === 'planned' && r.clientAnswer === 'no') return { text: 'The time doesn’t suit', late: true }
  if (r.status === 'held' && r.sharedAt) return { text: 'Notes shared', late: false }
  return null
}

export function MeetingsTable({ rows, team, columns, onReorder, onOpen, onAction, now, leadHref, mayChange, canDelete, onProject = false }: {
  rows: MeetingRow[]
  team: TeamMember[]
  columns: readonly TableColumn[]
  onReorder: (keys: string[]) => void
  onOpen: (r: MeetingRow) => void
  onAction: (r: MeetingRow, a: MeetingRowAction) => void
  /** The host's clock (never Date.now() in render). */
  now: number
  /** Tools › Meeting Copilot: the lead's Meetings tab, with the way back. */
  leadHref?: (r: MeetingRow) => string
  mayChange: boolean
  canDelete: (r: MeetingRow) => string | null
  /** (the calm UI build 2026-10-27, 3-14) a project's Client › Meetings — a Met log reads as the lead's, before the project began */
  onProject?: boolean
}) {
  const [menu, setMenu] = useState<string | null>(null)
  const widths = useColumnWidths('meetings')
  /* (Leads on the move, L4 — C-07 · C-11) ≤767 the meetings are cards the whole of which opens the meeting; a touch tablet keeps the table with its
     tablet set and the ⋮ as a frozen cell at the right (Open steps out — the meeting's name opens it). The server renders the desk. */
  const phone = useSheetLayout()
  const touchTablet = useMediaQuery(TOUCH_TABLET) && !phone
  const shown = touchTablet ? columns.map((c) => ({ ...c, track: TABLET_TRACKS[c.key] ?? c.track })) : columns
  /* (the restore 2026-10-31, R-69) the parked band holds Open (Rejoin while live) and the ⋮ again — the pair's room at a desk, as before */
  const tracks = gridTemplateFor(shown, widths, undefined, touchTablet ? ACTIONS_TRAIL.kebab : ACTIONS_TRAIL.pair)
  const headRow = useRef<HTMLDivElement>(null)
  const L0 = useColumnLayout(columns, headRow)
  const D = useColumnDrag(columns, onReorder)
  const L = { ...L0, style: (k: string) => ({ ...L0.style(k), ...D.style(k) }) }   /* (REG-614) the whole column travels */
  const [frame, overflowing] = useOverflowX()
  const memberOf = (id: string) => team.find((t) => t.id === id)
  const has = (k: string) => columns.some((c) => c.key === k)
  const cell = (k: string) => `${styles.cell} ${COL_CLASS[k] ?? ''} ${L.pinned(k) ? styles.pin : ''}`
  return (
    <div ref={frame} className={styles.card} role="table" aria-label="Meetings" data-drag-root="" data-kb-list="meeting" data-cols="meetings" data-overflow={overflowing || undefined} data-lead={has('lead') || undefined}
         style={{ '--tracks': tracks } as React.CSSProperties} data-testid="meetings-table"
         onScroll={(e) => { const el = e.currentTarget; el.toggleAttribute('data-scrolled', el.scrollLeft > 0); el.toggleAttribute('data-at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) }}>
      <div ref={headRow} className={styles.head} role="row">
        {columns.map((c) => (
          <div key={c.key} className={`${styles.hCell} ${COL_CLASS[c.key] ?? ''} ${c.pinned ? styles.pin : ''}`} role="columnheader" data-col={c.key} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)} {...D.head(c.key)}>
            <span className={styles.hLabel}>{c.label}</span>
            <ColumnResizer table="meetings" column={c.key} label={c.label} min={c.key === 'title' ? 160 : 80} />
          </div>
        ))}
        {/* (L4, C-07) the ⋮ column's head on a touch tablet — frozen right with the rows' cell */}
        {touchTablet ? <div className={`${styles.hCell} ${styles.hActions}`} role="columnheader" aria-label="Actions" data-col="actions" data-testid="meetings-actions-head" /> : null}
      </div>
      {rows.map((r) => {
        const s = standingOf(r, now)
        const waits = waitsLine(r, now)
        const people = r.memberIds.map(memberOf).filter((m): m is TeamMember => !!m)
        const second = sourceLine(r, onProject)
        const open = menu === r.id
        const noDelete = r.fromLog ? 'a Met log — edit it in the Move stage window' : canDelete(r)
        return (
          <MeetingRowView key={r.id} r={r} open={open} onToggle={() => setMenu((m) => (m === r.id ? null : r.id))} onClose={() => setMenu(null)} phone={phone} onOpen={() => onOpen(r)} openShown={!phone && !touchTablet}
            pick={(a) => { setMenu(null); onAction(r, a) }} mayChange={mayChange} noDelete={noDelete} planned={s.word === 'Upcoming'} due={s.word === 'Needs notes'}>
            <div className={cell('title')} role="cell" data-col="title" data-pin-edge={L.edge('title') || undefined} style={L.style('title')}>
              <span className={styles.titleStack}>
                <button type="button" className={styles.title} onClick={() => onOpen(r)} data-kb-open data-testid="meeting-title">{r.title}</button>
                {second ? <span className={styles.sub}>{second}</span> : null}
              </span>
            </div>
            {has('lead') ? (
              <div className={cell('lead')} role="cell" data-col="lead" data-pin-edge={L.edge('lead') || undefined} style={L.style('lead')}>
                {leadHref ? <Link href={leadHref(r)} className={styles.leadLink}>{r.leadName}</Link> : <span>{r.leadName}</span>}
              </div>
            ) : null}
            <div className={cell('when')} role="cell" data-col="when" data-pin-edge={L.edge('when') || undefined} style={L.style('when')}>
              <span className={styles.oneLine} data-testid="meeting-when">{r.startsAt ? displayWhenNear(new Date(r.startsAt), now) : '—'}</span>
            </div>
            <div className={cell('where')} role="cell" data-col="where" data-pin-edge={L.edge('where') || undefined} style={L.style('where')}>
              <span className={styles.titleStack}>
                <span className={styles.oneLine}>{r.whereKind}</span>
                {r.place ? <Tooltip label={r.place} whenCut><span className={`${styles.sub} ${styles.oneLine}`}>{r.place}</span></Tooltip> : null}
              </span>
            </div>
            <div className={cell('people')} role="cell" data-col="people" data-pin-edge={L.edge('people') || undefined} style={L.style('people')}>
              {/* (the calm UI build 2026-10-27, T-08) nobody on it: the cell stays quiet */}
              {people.length ? <span className={styles.people}>{people.slice(0, 2).map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={24} />)}{people.length > 2 ? <span className={styles.plus}>+{people.length - 2}</span> : null}</span> : null}
            </div>
            <div className={cell('status')} role="cell" data-col="status" data-pin-edge={L.edge('status') || undefined} style={L.style('status')} data-sub={waits ? '' : undefined}>
              <span className={styles.titleStack}>
                {/* (Vicky's pending calls 2026-11-25, R10-1 — "Chips on every list") the state as the outlined DS Tag every list draws a state with,
                    in its tone (`STANDING_TONE`); what waits stays under it */}
                <span className={styles.statusChip} data-testid="meeting-status"><Tag appearance="outlined" color={STANDING_TONE[s.word]}>{s.word}</Tag></span>
                {waits ? <span className={styles.waits} data-late={waits.late || undefined} data-testid="meeting-waits">{waits.text}</span> : null}
              </span>
            </div>
            <div className={cell('score')} role="cell" data-col="score" data-pin-edge={L.edge('score') || undefined} style={L.style('score')}>
              {/* (L4, C-11) a phone card names the figure it shows — "Deal score Maybe · 57" — where the column's head says it on a desk.
                  (the calm UI build 2026-10-27, 2-20 · W-040) the tier in a studio's words first, then the score; no score, a quiet cell */}
              {r.score !== null && r.score > 0 ? <span className={styles.oneLine} data-testid="meeting-score"><span className={styles.scoreWord}>Deal score </span>{tierLabel(r.score)} · {r.score}</span> : null}
            </div>
          </MeetingRowView>
        )
      })}
    </div>
  )
}

function MeetingRowView({ r, open, onToggle, onClose, pick, mayChange, noDelete, planned, due, children, phone = false, onOpen, openShown = false }: {
  /** (the Projects polish 2026-11-26 — R11) the row's own Open stands beside the ⋮ (a desk): the menu doesn't say it a second time */
  openShown?: boolean
  r: MeetingRow; open: boolean; onToggle: () => void; onClose: () => void; pick: (a: MeetingRowAction) => void
  mayChange: boolean; noDelete: string | null; planned: boolean; due: boolean; children: React.ReactNode
  /** (Leads on the move, L4 — C-11) a phone's card: a press anywhere that is not a control opens the meeting */
  phone?: boolean; onOpen?: () => void
}) {
  const kebab = useRef<HTMLSpanElement>(null)
  const live = r.status === 'live'
  const press = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, [role="menu"], [role="dialog"]')) return
    onOpen?.()
  }
  return (
    <div className={styles.row} role="row" data-kb-row data-kb-id={r.id} data-testid="meeting-row" data-status={r.status} onClick={phone ? press : undefined}>
      {children}
      <span className={styles.actions} data-open={open || undefined}>
        <span className={styles.actionsInner}>
          {/* (the restore 2026-10-31, R-69) Open beside the ⋮ on the row's hover again — Rejoin while live. (the calm UI build 2026-10-27) the ⋮ is the
              grey house IconButton. (the Projects polish 2026-11-26) The desk's hover pair keeps the mock's primary ⋮ (606:75167); a phone's card
              wears it at rest on every card, so there it is the neutral house IconButton, as the project and to-do cards' ⋮. */}
          <span className={styles.float}>
            <Button variant="primary" appearance="outlined" onPress={() => pick('open')}>{live ? 'Rejoin' : 'Open'}</Button>
          </span>
          <span className={styles.menuWrap} ref={kebab}>
            <span className={styles.float}>
              <Tooltip label="More actions" disabled={open}>
                <IconButton icon="more_vert" variant={phone ? undefined : 'primary'} label={`More actions for ${r.title}`} aria-haspopup="menu" aria-expanded={open} onClick={onToggle} />
              </Tooltip>
            </span>
            <PortalMenu open={open} anchor={kebab} onClose={onClose} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle={r.title}>
              {openShown ? null : <DropdownItem onSelect={() => pick('open')}>{live ? 'Rejoin the meeting' : r.status === 'held' ? 'Open the summary' : 'Open'}</DropdownItem>}
              {mayChange && planned ? <DropdownItem onSelect={() => pick('start')}>Start the meeting</DropdownItem> : null}
              {mayChange && (planned || due) ? <DropdownItem onSelect={() => pick('edit')}>Change the plan</DropdownItem> : null}
              {mayChange && planned ? <DropdownItem onSelect={() => pick('invite')}>Send the invitation</DropdownItem> : null}
              {mayChange && (due || (r.fromLog && !r.notes) || (r.fromLog && r.notes)) ? <DropdownItem onSelect={() => pick('write')}>Write it up</DropdownItem> : null}
              {mayChange && r.status === 'planned' ? <DropdownItem onSelect={() => pick('cancel')}>Cancel the meeting</DropdownItem> : null}
              {mayChange ? <DropdownItem tone="danger" disabled={!!noDelete || live} title={live ? 'end it first' : noDelete ?? undefined} onSelect={() => pick('delete')}>Delete</DropdownItem> : null}
            </PortalMenu>
          </span>
        </span>
      </span>
    </div>
  )
}
