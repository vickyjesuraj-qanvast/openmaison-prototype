'use client'

import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ds'
import { Dropdown, DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { ToolbarSearch } from '@/components/om/toolbar-search'
import { ShowPill } from '@/components/projects/overview/show-pill'   // (the Projects polish 2026-11-26) the house "Show: All ▾" pill (R9)
import { useSheetLayout } from '@/components/om/sheet'
import styles from './meetings-toolbar.module.css'

export type NewMeetingKind = 'plan' | 'now' | 'write' | 'record'
export type MeetingTodo = 'save' | 'write'

/**
 * (pending modules S23) The meetings list's toolbar — the house tab toolbar (components/om/tab-toolbar.module.css, REG-729): the title (or a
 * project's view switch), the to-do chips while something waits (REG-666: briefs to save to the lead · meetings whose notes aren't in) — since the
 * Projects polish 2026-11-26 the house "Show: All ▾" pill whose rows they are —, New Meeting ▾ (Plan a meeting · Start one now · Write one up ·
 * Upload a recording), search, Column settings, ⋮ (Deleted Meetings · Meeting settings); on a project New Meeting ▾ follows the search and the
 * columns (`newLast`). `bare` while the list is empty: the empty card carries the ways in (REG-735). *(invented copy)*
 */
export function MeetingsToolbar({ title, bare, query, onQuery, onNew, onColumns, todos, onMenu, mayChange, hideNew = false, onReports, newLast = false }: {
  /** (the Projects polish 2026-11-26 — Vicky's shot 4) On a project the views end with their create, as Updates · Issues · Choices do (R8):
      search · Column settings · + New meeting ▾ · ⋮. (round 15 2026-11-27, call 9 — his "as you recommend") a lead's tab too: one grammar on both
      record pages, as the lead's To-dos tab already was. Off only where no create stands in the toolbar (Meeting Copilot's is its page header's). */
  newLast?: boolean
  /** Tools › Meeting Copilot keeps New Meeting ▾ in its page header (the Tasks page's shape, REG-466) */
  hideNew?: boolean
  /** (the calm UI build 2026-10-27, 1-30 · 2-47) Tools › Meeting Copilot's door into Company › Reports › Meetings — the ⋮'s first row "Reports"
      (it was the header's outlined "Insights"); absent where the viewer doesn't read that report, or before a first meeting */
  onReports?: () => void
  title: ReactNode
  bare: boolean
  query: string; onQuery: (q: string) => void
  onNew: (k: NewMeetingKind) => void
  onColumns?: () => void
  todos: { save: number; write: number; /** every meeting the list holds */ total: number; on: MeetingTodo | null; onPick: (k: MeetingTodo | null) => void }
  onMenu: (a: 'deleted' | 'settings') => void
  mayChange: boolean
}) {
  const [menu, setMenu] = useState<'more' | null>(null)
  const pick = (fn: () => void) => () => { setMenu(null); fn() }
  const add = mayChange && !hideNew ? <NewMeetingMenu onNew={onNew} plus={newLast} /> : null
  /* (the Projects polish 2026-11-26 — Vicky's shot 4: "≡ Needs notes · 1" stood as a purple toggle beside New) which meetings the list shows is the
     house "Show: All ▾" pill (R9), as Updates' and Issues' — each to-do a row with its count (Needs notes · 1 · Summaries to save · 1), the pill's
     applied dot while one is on. It stands only while something waits (with nothing to narrow to, the list is All). The chips' words, counts and
     press are the menu's rows; the tab's own count (the strip's "Meetings · 1") still says what waits at rest. */
  const waiting = todos.save > 0 || todos.write > 0
  const phone = useSheetLayout({ sideways: false })   // ≤767 the pill takes a line of its own under the title and the glyphs (the calm build's T-15 place for the chips)
  const show = waiting ? (
    <span className={styles.todo} data-testid="meetings-show">
      <ShowPill testId="meetings-show-pill" value={todos.on ?? 'all'} defaultValue="all" sheetTitle="Show" onChange={(v) => todos.onPick(v === 'save' || v === 'write' ? v : null)}
                options={[
                  { value: 'all', label: 'All', count: todos.total },
                  ...(todos.write > 0 ? [{ value: 'write', label: 'Needs notes', count: todos.write }] : []),
                  ...(todos.save > 0 ? [{ value: 'save', label: 'Summaries to save', count: todos.save }] : []),
                ]} />
    </span>
  ) : null
  /* (the phone pass 2026-11-29 — B3 · B10, REG-7265) a lead's tab and Meeting Copilot (the title is words): on a phone the pill stands in the
     title's place — "All meetings" and "Show: All" said the same — and the ⋮ stays with the glyphs, ONE row of chrome (it was the title and the
     glyphs, then the pill with a lone ⋮ on a row of its own). The heading stays for a screen reader. A project's view switch keeps its line. */
  const words = typeof title === 'string'
  const pillFirst = !bare && !!show && words
  const pillLine = phone && !bare && !!show && !words
  const more = (
    <span className={styles.menuWrap} data-more="">
      <Tooltip label="More options" disabled={menu === 'more'}>
        <IconButton icon="more_vert" label="More options" aria-haspopup="menu" aria-expanded={menu === 'more'} onClick={() => setMenu((m) => (m === 'more' ? null : 'more'))} />
      </Tooltip>
      <Dropdown open={menu === 'more'} onClose={() => setMenu(null)} align="right" width={MENU_WIDTH.wide} sheetTitle="Meetings">
        {/* (the restore 2026-10-31, R-67) a second door to the header's Reports — the handle went back to the header's button */}
        {onReports ? <DropdownItem onSelect={pick(onReports)} testId="meetings-reports">Reports</DropdownItem> : null}
        <DropdownItem onSelect={pick(() => onMenu('settings'))}>Meeting settings</DropdownItem>
        <DropdownItem onSelect={pick(() => onMenu('deleted'))}>Deleted meetings</DropdownItem>
      </Dropdown>
    </span>
  )
  return (
    <div className={styles.bar} data-new-last={newLast || undefined} data-pill-first={pillFirst || undefined}>
      {typeof title === 'string' ? <h2 className={styles.title}>{title}</h2> : title}
      <div className={styles.actions}>
        {bare ? null : (<>
          {phone && !words ? null : show}
          {newLast ? null : add}
          <ToolbarSearch query={query} onQuery={onQuery} placeholder="Search meetings…" label="Search meetings" />
          {onColumns ? <Tooltip label="Column settings"><IconButton icon="tune" label="Column settings" onClick={onColumns} /></Tooltip> : null}
          {newLast ? add : null}
        </>)}
        {pillLine ? null : more}
      </div>
      {/* (the Projects polish 2026-11-26) a phone's second line: the pill at its start and the ⋮ at its end — the three glyphs no longer fit beside a
          project's "View: Meetings · n more" pill, so the list's ⋮ (Meeting settings · Deleted meetings) rides with the list's own filter */}
      {pillLine ? <div className={styles.todoLine}>{show}{more}</div> : null}
    </div>
  )
}

/** New Meeting ▾ — Plan a meeting · Start a meeting now · Write up a meeting · Upload a recording. `filled` in a page header (Tools' page). */
export function NewMeetingMenu({ onNew, filled = false, plus = false }: { onNew: (k: NewMeetingKind) => void; filled?: boolean; /** (the Projects polish 2026-11-26) "+ New meeting ▾", as its siblings' creates wear the + on a project */ plus?: boolean }) {
  const [open, setOpen] = useState(false)
  const sheet = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the one-row toolbar is a ≤767 stylesheet; held sideways the tablet's toolbar has the width
  const pick = (k: NewMeetingKind) => () => { setOpen(false); onNew(k) }
  return (
    <span className={styles.menuWrap}>
      {/* (the phone pass 2026-11-29 — B10, REG-7274) in a page header (Meeting Copilot) the phone's square is filled, as the desk's button is — the
          place's one filled button (it read outlined on a phone); a record tab's stays outlined */}
      {sheet ? (
        <Tooltip shortcut="create" label="New meeting">
          <IconButton icon="add" label="New meeting" variant={filled ? 'filled' : 'primary'} aria-haspopup="menu" aria-expanded={open} data-kb="create" data-kb-label="New meeting" onClick={() => setOpen((o) => !o)} />
        </Tooltip>
      ) : (
        <Button variant="primary" appearance={filled ? 'filled' : 'outlined'} iconStart={plus ? <Icon name="add" size={20} /> : undefined} iconEnd={<span className={styles.chev} data-open={open || undefined}><Icon name="keyboard_arrow_down" size={20} /></span>}
                aria-haspopup="menu" aria-expanded={open} data-kb="create" data-kb-label="New meeting" onPress={() => setOpen((o) => !o)} data-testid="meetings-new">New meeting</Button>
      )}
      <Dropdown open={open} onClose={() => setOpen(false)} align={filled || plus ? 'right' : 'left'} width={MENU_WIDTH.wide} sheetTitle="New meeting">
        <DropdownItem onSelect={pick('plan')} help="When and where, with a reminder">Plan a meeting</DropdownItem>
        <DropdownItem onSelect={pick('now')} help="Meeting Copilot opens now">Start a meeting now</DropdownItem>
        <DropdownItem onSelect={pick('write')} help="From your notes, after it">Write up a meeting</DropdownItem>
        <DropdownItem onSelect={pick('record')} help="Kept in Files, with its transcript">Upload a recording</DropdownItem>
      </Dropdown>
    </span>
  )
}
