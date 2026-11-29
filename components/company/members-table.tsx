'use client'

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { Button } from '@/components/ds'
import { Avatar } from '@/components/om/avatar'
import { IconButton } from '@/components/om/icon-button'
import { MetaChip } from '@/components/om/meta-chip'
import { PortalMenu } from '@/components/om/portal-menu'
import { Tooltip } from '@/components/om/tooltip'
import { ColumnResizer, useColumnWidths } from '@/components/om/column-resize'
import { ACTIONS_TRAIL, gridTemplateFor, useColumnLayout, type TableColumn, type TableColumnDef } from '@/components/om/table-columns'
import { useColumnDrag } from '@/components/om/column-drag'
import { useOverflowX } from '@/components/om/use-overflow-x'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { MEMBER_LIST, MEMBER_PANEL, MEMBER_WORDS } from '@/lib/company/copy'
import type { MemberRow } from '@/lib/company/members'
import styles from './members-view.module.css'

/**
 * (Members calm 2026-11-22 — Vicky: "this members page looks soo overwhelming and out of our design standard compared to other listing and edit
 * detailed/edit pages") Company › Members as a house list: the Leads listing's table model on the table core (REG-430 · REG-727) — Column
 * settings (REG-454), the Member column locked and frozen, heads that drag with the whole column, widths dragged in memory only, the card
 * scrolling sideways — one quiet row a member: who (face · name · "(you)" · email), their role, who they report to, the leads they hold, their
 * projects against their capacity, whether they take new leads. A press anywhere on the row opens the member's panel (the to-do's model, REG-5541);
 * the row's own tools — its one verb (an invitation's Send again, a deactivated member's Reactivate) and the ⋮ — wait for the pointer, keyboard
 * focus or their open menu (the calm lists' rule, REG-5780…), at rest under a finger. ≤767 the rows are the house's phone cards.
 */

export type MemberScope = 'active' | 'invited' | 'deactivated'
export type MemberMenuItem = { label: string; run: () => void; tone?: 'danger'; help?: string; disabled?: boolean; testId?: string }
/** What one row says and offers — the page works it out (members-view.tsx), the table only draws it. */
export type MemberLine = {
  m: MemberRow
  /** "Designer · 1 exception" — the Role box's own words, and the exceptions said on a hover or a tap */
  role: string
  roleTip: string | null
  /** a Designer's manager ("No manager"), a Manager's team in words, else null ("—") */
  reportsTo: string | null
  /** "2 of 4" — null where the Workload isn't the viewer's to read, or the role runs no projects; the card says it whole ("2 of 4 projects") */
  projects: string | null
  projectsLong?: string | null
  /** "Open" · "Not taking" — null for a role that takes no leads */
  newLeads: string | null
  signature: string | null
  portal: string | null
  /** the chip beside the name while they haven't come in */
  chip: { words: string; tone: 'yellow' | 'default' } | null
  /** a deactivated member's second line ("Deactivated 12 Nov"), in place of the email — the card's says the role too ("Designer · deactivated 12 Nov") */
  line?: string | null
  cardLine?: string | null
  /** the row's one verb, on its tools beside the ⋮ — an invitation's Send again, a deactivated member's Reactivate (or its resting twin) */
  verb?: ReactNode
  menu: MemberMenuItem[]
}

/** The list's columns — ONE registry the table, Column settings and the phone card read. Projects only for whoever sees the Workload view;
    Leads and New leads shown to whoever assigns leads (`assigns`), in Column settings for a Designer; Signature and About page rest in Column
    settings. A touch tablet opens without Projects (`tabletHidden`).
    (One Settings follow-up 2026-11-28, REG-7186) `verbs` — a row the list shows carries its verb (an invitation's Send again, a deactivated
    member's Reactivate), so the trail is the pair's 128, not the ⋮'s 48: Projects then rests below the window its columns need (the default
    floors + the pair + the desk's chrome, as REG-7182's marks), frame-aware beside Settings' list — at 1440 the six ran 80 past its 1074. A saved
    set wins, a touch tablet's set is untouched, and Projects is one tick away in Column settings. */
export function memberColumnDefs(projects: boolean, assigns = true, verbs = false): TableColumnDef[] {
  const C = MEMBER_LIST.columns
  const defs: TableColumnDef[] = [
    { key: 'member', label: C.member, track: 'minmax(260px, 260fr)', locked: true },
    { key: 'role', label: C.role, track: 'minmax(200px, 200fr)' },
    { key: 'reportsTo', label: C.reportsTo, track: 'minmax(218px, 218fr)' },   /* (One Settings 2026-11-28, fx13-f) 220 → 218: the six and the ⋮ fill Settings' 1074 frame at 1440 (they ran 2 past); a name here is ≤ 10 letters */
    { key: 'leads', label: C.leads, track: 'minmax(96px, 96fr)', hidden: !assigns },
    ...(projects ? [{ key: 'projects', label: C.projects, track: 'minmax(116px, 116fr)', tabletHidden: true }] : []),
    { key: 'newLeads', label: C.newLeads, track: 'minmax(136px, 136fr)', hidden: !assigns },
    { key: 'signature', label: C.signature, track: 'minmax(124px, 124fr)', hidden: true },
    { key: 'portal', label: C.portal, track: 'minmax(132px, 132fr)', hidden: true },
  ]
  if (!verbs || !projects) return defs
  const floor = (track: string) => Number(/minmax\((\d+)px/.exec(track)?.[1] ?? 0)
  const need = defs.filter((d) => !d.hidden).reduce<number>((n, d) => n + floor(d.track), ACTIONS_TRAIL.pair)
  return defs.map((d) => (d.key === 'projects' ? { ...d, deskHiddenBelow: need + DESK_CHROME } : d))
}
/** the rail, the gutters, the frame's padding and borders around a desk table — a `deskHiddenBelow` mark is the table's need + this (REG-7182) */
const DESK_CHROME = 126
/** (the house's touch-tablet tracks, the Projects table's TABLET_TRACKS) the floors a 1024 frame holds the five tablet columns on */
const TABLET_TRACKS: Record<string, string> = { member: 'minmax(220px, 220fr)', role: 'minmax(160px, 160fr)', reportsTo: 'minmax(176px, 176fr)', leads: 'minmax(84px, 84fr)', newLeads: 'minmax(120px, 120fr)' }

const none = <span className={styles.none}>—</span>
/** The list's handles, the old page's own (the probes' and the guard's): the Active / Invited list and its rows, the Deactivated list and its rows. */
const HANDLE = { list: { testId: 'members-table' }, row: { testId: 'member-row' }, inactiveList: { testId: 'members-inactive' }, inactiveRow: { testId: 'member-inactive' } } as const

export function MembersTable({ lines, columns, onReorder, onOpen, openId, freshId, inactive = false, tablet = false, label }: {
  lines: MemberLine[]
  columns: readonly TableColumn[]
  onReorder: (keys: string[]) => void
  onOpen: (m: MemberRow) => void
  /** the member whose panel is open — their row is lit, as a vendor's is */
  openId: string | null
  /** the member just added or landed on (`?open=`) — their row pulses once */
  freshId: string | null
  /** the Deactivated list: its rows keep their own handle (`member-inactive`) */
  inactive?: boolean
  tablet?: boolean
  label: string
}) {
  const widths = useColumnWidths('members')
  const verbs = lines.some((l) => l.verb)
  const tracks = gridTemplateFor(tablet ? columns.map((c) => ({ ...c, track: TABLET_TRACKS[c.key] ?? c.track })) : columns, widths, undefined, verbs ? ACTIONS_TRAIL.pair : ACTIONS_TRAIL.kebab)
  const headRow = useRef<HTMLDivElement>(null)
  const L0 = useColumnLayout(columns, headRow)
  const D = useColumnDrag(columns, onReorder)
  const L = { ...L0, style: (key: string) => ({ ...L0.style(key), ...D.style(key) }) }   /* (REG-614) the whole column travels with its head */
  const [frame, overflowing] = useOverflowX()
  /* (P-11, the Projects table's tablet rule) whether the table's right end is in view — the frozen ⋮'s shadow says more lies to its left */
  useEffect(() => {
    const el = frame.current
    if (!tablet || !el || typeof ResizeObserver === 'undefined') return
    const mark = () => el.toggleAttribute('data-at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 2)
    mark()
    const ro = new ResizeObserver(mark); ro.observe(el)
    const head = el.querySelector('[role="row"]'); if (head) ro.observe(head)
    return () => ro.disconnect()
  }, [frame, tablet, columns])
  const [menuRow, setMenuRow] = useState<string | null>(null)
  const pin = (key: string) => (L.pinned(key) ? ` ${styles.pin}` : '')
  const cell = (l: MemberLine, key: string): ReactNode => {
    const m = l.m
    switch (key) {
      case 'member': return (
        <span className={styles.who}>
          <Avatar name={m.name} color={m.color} size={36} tooltip={false} />
          <span className={styles.whoText}>
            {/* the name's own span keeps the row's words a probe reads ("Dane (you)", "Nadia Lim Invited") */}
            <span className={styles.name}>
              <Tooltip label={m.name} whenCut>
                <button type="button" className={styles.nameBtn} onClick={() => onOpen(m)} data-kb-open data-testid="member-open" aria-label={`Open ${m.name}`}>{m.name}</button>
              </Tooltip>
              {m.isYou ? <span className={styles.you}>(you)</span> : null}
              {l.chip ? <MetaChip color={l.chip.tone}>{l.chip.words}</MetaChip> : null}
            </span>
            <span className={styles.email}>{l.line ?? m.email ?? '—'}</span>
          </span>
        </span>
      )
      case 'role': return l.roleTip ? <Tooltip label={l.roleTip}><span className={styles.cellText}>{l.role}</span></Tooltip> : <span className={styles.cellText}>{l.role}</span>
      case 'reportsTo': return l.reportsTo ? <span className={styles.cellText}>{l.reportsTo}</span> : none
      case 'leads': return <span className={styles.num}>{m.leadCount}</span>
      case 'projects': return l.projects ? <span className={styles.num}>{l.projects}</span> : none
      case 'newLeads': return l.newLeads ? <span className={l.newLeads === MEMBER_LIST.open ? styles.cellText : styles.quiet}>{l.newLeads}</span> : none
      case 'signature': return l.signature ? <span className={styles.cellText}>{l.signature}</span> : none
      case 'portal': return l.portal ? <span className={styles.cellText}>{l.portal}</span> : none
      default: return null
    }
  }
  /* (To-dos round 2, D7) a press anywhere on the row opens the member; a control inside keeps its own press, and so does a press inside a portalled
     menu or picker */
  const press = (e: ReactMouseEvent<HTMLDivElement>, m: MemberRow) => {
    const t = e.target as HTMLElement
    if (!e.currentTarget.contains(t)) return
    if (t.closest('button, a, input, label, [role="menu"], [role="dialog"], [data-no-open]')) return
    onOpen(m)
  }
  return (
    <div ref={frame} className={styles.card} role="table" aria-label={label} data-drag-root="" data-kb-list="member" data-cols="members"
         data-overflow={overflowing || undefined} data-tablet={tablet || undefined} data-testid={(inactive ? HANDLE.inactiveList : HANDLE.list).testId}
         style={{ '--tracks': tracks } as CSSProperties}
         onScroll={(e) => { const el = e.currentTarget; el.toggleAttribute('data-scrolled', el.scrollLeft > 0); if (tablet) el.toggleAttribute('data-at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) }}>
      <div ref={headRow} className={styles.head} role="row">
        {columns.map((c) => (
          <div key={c.key} className={`${styles.hCell}${pin(c.key)}`} role="columnheader" data-col={c.key} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)} {...D.head(c.key)}>
            <span className={styles.hLabel}>{c.label}</span>
            <ColumnResizer table="members" column={c.key} label={c.label} min={c.locked ? 200 : 72} />
          </div>
        ))}
      </div>
      {lines.map((l) => {
        const m = l.m
        return (
          <div key={m.id} className={styles.row} role="row" data-kb-row data-kb-id={m.id} onClick={(e) => press(e, m)}
               data-testid={(inactive ? HANDLE.inactiveRow : HANDLE.row).testId} data-role={m.role} data-member-id={m.id}
               data-selected={openId === m.id || undefined} data-fresh={freshId === m.id || undefined} data-picking={menuRow === m.id || undefined}>
            {columns.map((c) => (
              <div key={c.key} className={`${styles.cell}${pin(c.key)}`} role="cell" data-col={c.key} data-pin-edge={L.edge(c.key) || undefined} style={L.style(c.key)}>{cell(l, c.key)}</div>
            ))}
            <span className={styles.actions} data-open={menuRow === m.id || undefined} data-no-open="">
              <span className={styles.actionsInner}>
                {l.verb ? <span className={styles.float}>{l.verb}</span> : null}
                <RowMenu line={l} open={menuRow === m.id} onToggle={() => setMenuRow((r) => (r === m.id ? null : m.id))} onClose={() => setMenuRow(null)} />
              </span>
            </span>
          </div>
        )
      })}
    </div>
  )
}

/** The row's ⋮ — the house PortalMenu anchored to its button, a sheet on a phone; a refused row says why in the row (REG-728). */
export function RowMenu({ line, open, onToggle, onClose, card = false }: { line: MemberLine; open: boolean; onToggle: () => void; onClose: () => void; /** a phone card's ⋮ (no plate) */ card?: boolean }) {
  const anchor = useRef<HTMLSpanElement>(null)
  if (!line.menu.length) return null
  const button = (
    <Tooltip label="More actions" disabled={open}>
      {/* (the phone pass 2026-11-29 — REG-7383) a card's ⋮ is the bare glyph (a ⋮ is never purple, R5); the desk row's stays as it was */}
      <IconButton icon="more_vert" label={`More actions for ${line.m.name}`} variant={card ? 'bare' : 'primary'} size={card ? 24 : undefined} iconSize={card ? 24 : undefined} iconWeight={card ? 300 : undefined} aria-haspopup="menu" aria-expanded={open} onClick={onToggle} data-testid="member-more" />
    </Tooltip>
  )
  return (
    <span className={styles.menuWrap} ref={anchor}>
      {card ? button : <span className={styles.float}>{button}</span>}
      <PortalMenu open={open} anchor={anchor} onClose={onClose} align="right" width={MENU_WIDTH.wide} role="menu" sheetTitle={line.m.name}>
        {line.menu.map((a) => (
          <DropdownItem key={a.label} onSelect={() => { onClose(); a.run() }} tone={a.tone} help={a.help} disabled={a.disabled} testId={a.testId}>{a.label}</DropdownItem>
        ))}
      </PortalMenu>
    </span>
  )
}

/** ≤767: the house phone card for a list (the Leads cards' model — components/leads/lead-cards.module.css, composed): the face and the name (a tap
    opens the member), the role, one line of state; the row's verb and ⋮ at its foot. Each card keeps its row's handle and marks. */
export function MemberCards({ lines, onOpen, freshId, inactive = false, label }: { lines: MemberLine[]; onOpen: (m: MemberRow) => void; freshId: string | null; inactive?: boolean; label: string }) {
  const [menuRow, setMenuRow] = useState<string | null>(null)
  return (
    <ul className={styles.cards} aria-label={label} data-testid={(inactive ? HANDLE.inactiveList : HANDLE.list).testId}>
      {lines.map((l) => {
        const m = l.m
        const state = [l.reportsTo, l.newLeads === MEMBER_LIST.notTaking ? MEMBER_WORDS.closed : null, MEMBER_PANEL.leads(m.leadCount), l.projectsLong ?? null].filter(Boolean).join(' · ')
        return (
          <li key={m.id} className={styles.mCard} data-testid={(inactive ? HANDLE.inactiveRow : HANDLE.row).testId} data-role={m.role} data-member-id={m.id} data-fresh={freshId === m.id || undefined}>
            <div className={styles.mHead}>
              <Avatar name={m.name} color={m.color} size={36} tooltip={false} />
              <span className={styles.whoText}>
                <span className={styles.name}>
                  <button type="button" className={styles.mName} onClick={() => onOpen(m)} data-testid="member-open">{m.name}</button>
                  {m.isYou ? <span className={styles.you}>(you)</span> : null}
                  {l.chip ? <MetaChip color={l.chip.tone}>{l.chip.words}</MetaChip> : null}
                </span>
                <span className={styles.mSub}>{l.cardLine ?? l.role}</span>
              </span>
            </div>
            {inactive ? null : <p className={styles.mLine}>{state}</p>}
            {/* (the phone pass 2026-11-29 — REG-7383, rule 2) the card's ⋮ rides its top-right corner, a bare glyph in its 44 box — never a purple
                square on a row of its own; the foot holds the row's verb alone (an invitation's Send again, a deactivated member's Reactivate) */}
            {l.menu.length ? (
              <span className={styles.mKebab}>
                <RowMenu line={l} card open={menuRow === m.id} onToggle={() => setMenuRow((r) => (r === m.id ? null : m.id))} onClose={() => setMenuRow(null)} />
              </span>
            ) : null}
            {l.verb ? <div className={styles.mFoot}>{l.verb}</div> : null}
          </li>
        )
      })}
    </ul>
  )
}

/** The verb's text button, the house Row's (T-02) — a phone card's and a row's alike. */
export function RowVerb({ label, onPress, busy, testId }: { label: string; onPress: () => void; busy?: boolean; testId?: string }) {
  return <Button appearance="text" isDisabled={busy} onPress={onPress} data-testid={testId}>{label}</Button>
}
