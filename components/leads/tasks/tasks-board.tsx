'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import NextLink from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from '@/components/om/icon'
import { Avatar } from '@/components/om/avatar'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { ScrollPagers } from '@/components/om/scroll-pagers'
import { PortalMenu } from '@/components/om/portal-menu'
import { useHere } from '@/components/om/use-here'
import { EDGE_ZONE, edgeStep, useLiftDrag } from '@/components/om/use-lift-drag'
import { DropdownItem, MENU_WIDTH } from '@/components/leads/dropdown'
import { displayDue } from '@/lib/format'
import { spring } from '@/lib/motion'
import { withFrom } from '@/lib/nav'
import { outsideOf } from '@/lib/leads/outside'
import { countOf, wordsFor } from '@/lib/menu/model'
import { dueWordsIn, type TaskGroup } from '@/lib/leads/task-groups'   // (Vicky's pending calls 2026-11-25, OD-8) the Overdue column's cards say their day alone
import type { TaskRow } from '@/lib/leads/tasks'
import type { TasksBoardProps } from './board-contract'
import type { TaskRowAction } from './tasks-table'
import { OutsideBadge } from './outside-person'
import { dueChip } from './task-card-words'
import { cardClientOf, isMilestoneGroup, lateWords, moveChoices } from './tasks-board-words'
import styles from './tasks-board.module.css'

/*
 * (To-dos round 2 — Vicky 20 Nov 2026: "go with all your recommendations and build it"; D10, the drawing todo-c2-kanban.png's right half,
 * "Round 2 · calm Kanban") The To-dos' Kanban — the Leads listing's board (components/leads/kanban/board.tsx: its columns, its cards, its
 * drag), made calm: neutral columns, no dividers, one red word for what's overdue, "Add a to-do" where a column ends. It draws and reports; the
 * orchestrator (lead-tasks.tsx) owns every state and every server call (board-contract.ts).
 *
 *   Columns  — the groups, in their order (Due date · Client · Milestone). A head: the name (Overdue in red words) and the count; a client's
 *              column adds its record under the name ("P-2026-002 · HDB 5-Room"), "n overdue" in red and Go to project / Go to lead.
 *   Cards    — the client line (unless the columns are the clients) · the ring + the title (bold and the unseen band until opened) · the due
 *              day in short words (overdue in red) + the members' faces. A press anywhere opens the to-do; the ring, the faces and the ⋮ keep
 *              their own presses. The ⋮ and the person_add beside the faces show under the pointer, on focus and while their menu or picker
 *              is open — always under a finger. A to-do ticked here stays where it was, its ring filled green, its title struck through.
 *   Moving   — a mouse drags a card (the house lift, components/om/use-lift-drag.ts: a clone follows the pointer, the card's slot dims, a
 *              column it may go to rings when pointed at, one it may not dims, Escape puts it back). A keyboard and a finger use ⋮ › Move to….
 *              Either way the board calls `onMove(task, group, card)` — the host moves it, or asks (a date) beside the card.
 */

const COLUMN_STEP = 280    // a column's floor + the board's gap: the pagers move by whole columns
const BOARD_FLOOR = 360    // the board never shrinks under this on a short window: the page scrolls instead
const FACES = 2            // the faces a card shows before "+n" (the list row's two)

/** A drop the host was handed: the clone holds where it was dropped until the card lands (it leaves this column, or its date / milestone
 *  changes), or — when the host asked something beside the card (a date picker) — springs back so the question sits beside the card. */
const HOLD_MS = 4000

/** The board stands as tall as the page leaves it: from its own top to the window's end, less what the page keeps under it — the bottom padding
 *  of each box that holds it, and anything that follows it in a column (a gap, a zero-height host still takes its gap). The columns scroll
 *  inside it; the page doesn't. Measured, never read in render (React's purity rule) — it follows the window and the page above it. */
function useFillHeight(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const below = () => {
      let sum = 0
      for (let n: Element = el; n.parentElement && n !== document.body; n = n.parentElement) {
        const parent = n.parentElement, pcs = getComputedStyle(parent)
        const flex = pcs.display.includes('flex'), grid = pcs.display.includes('grid')
        const stacks = flex ? pcs.flexDirection.startsWith('column') : !grid   // a row of boxes (the rail beside the page) puts nothing under it
        if (stacks) {
          const gap = flex ? parseFloat(pcs.rowGap) || 0 : 0
          for (let s = n.nextElementSibling; s; s = s.nextElementSibling) {
            const cs = getComputedStyle(s)
            if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none' || cs.display === 'contents' || s.tagName === 'SCRIPT') continue
            sum += gap + s.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0)
          }
        }
        if (parent !== document.body) sum += (parseFloat(pcs.paddingBottom) || 0) + (parseFloat(pcs.borderBottomWidth) || 0)
      }
      return sum
    }
    const fit = () => {
      const top = el.getBoundingClientRect().top + window.scrollY
      const h = `${Math.max(BOARD_FLOOR, Math.floor(window.innerHeight - top - below()))}px`
      if (el.style.height !== h) el.style.height = h
    }
    /* (r19 regression 2026-12-04) the board is the page's end: the shell gives it no end room (app-shell.module.css `data-om-fills`) */
    document.documentElement.setAttribute('data-om-fills', '')
    fit()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit)
    ro?.observe(document.body)
    /* (r19 triage — a bug fix) the shell writes the page's end room only while the page runs past the screen (`<html data-overflows>`, round 19's
       F-1): a fit taken while the board's first, unmeasured height overflowed counted that end room and left the board 48 short once it went —
       the body's box never changes, so the observer above never heard it. Refit when the page's overflow flips. */
    const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(fit)
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-overflows'] })
    window.addEventListener('resize', fit)
    return () => { ro?.disconnect(); mo?.disconnect(); window.removeEventListener('resize', fit); document.documentElement.removeAttribute('data-om-fills') }
  }, [ref])
}

/** "While its picker is open": a press on the faces / person_add keeps them shown until the next press or Escape lands outside a dialog. */
function usePicking(): [boolean, () => void] {
  const [picking, setPicking] = useState(false)
  useEffect(() => {
    if (!picking) return
    const off = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== 'Escape') return
      if (e instanceof PointerEvent && e.target instanceof Element && e.target.closest('[role="dialog"]')) return
      setPicking(false)
    }
    /* the press that opened it is still on its way down — listen from the next frame */
    const raf = requestAnimationFrame(() => { document.addEventListener('pointerdown', off, true); document.addEventListener('keydown', off, true) })
    return () => { cancelAnimationFrame(raf); document.removeEventListener('pointerdown', off, true); document.removeEventListener('keydown', off, true) }
  }, [picking])
  return [picking, () => setPicking(true)]
}

export function TasksBoard({ groups, tasks, now, unseen, kept, showClient, milestoneOf, onOpen, onToggleDone, onAssign, onRowMenu, onAdd, canDrop, onMove }: TasksBoardProps) {
  const T = wordsFor('todo')
  const wrapRef = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  useFillHeight(wrapRef)
  const here = useHere(usePathname(), ['open', 'panel', 'add', 'new', 'deleted'])
  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks])
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const movable = !!canDrop && !!onMove

  return (
    <div ref={wrapRef} className={styles.boardWrap} data-testid="tasks-board">
      {/* (REG-713) J / K walk the cards column by column, ↵ opens the one the cursor is on (its title carries data-kb-open) */}
      <motion.div ref={boardRef} className={styles.board} layoutScroll data-kb-list="task" aria-label={T.Many}>
        {groups.map((g) => {
          const cards = g.ids.map((id) => byId.get(id)).filter((t): t is TaskRow => !!t)
          const name = g.label || T.Many
          return (
            <section key={g.key} className={styles.column} data-group={g.key} aria-label={`${name}, ${countOf(cards.length, 'todo')}`} data-testid="task-board-column">
              <div className={styles.colHead}>
                <div className={styles.colLine}>
                  <h3 className={styles.colName} data-tone={g.tone}>{name}</h3>
                  <span className={styles.colCount} data-testid="task-board-count">{cards.length}</span>
                  {g.href ? (
                    <Tooltip label={g.hrefLabel ?? 'Open'}>
                      <NextLink href={withFrom(g.href, here)} className={styles.colGo} aria-label={`${g.hrefLabel ?? 'Open'} — ${name}`} data-testid="task-board-go">
                        <Icon name="open_in_new" size={20} weight={300} />
                      </NextLink>
                    </Tooltip>
                  ) : null}
                </div>
                {g.sub ? (
                  <div className={styles.colSub} data-testid="task-board-sub">
                    <span className={styles.colRecord}>{g.sub}</span>
                    {g.late > 0 ? <><span className={styles.colDot} aria-hidden>·</span><span className={styles.colLate}>{lateWords(g.late)}</span></> : null}
                  </div>
                ) : null}
              </div>
              <motion.div className={styles.colBody} data-col-body layoutScroll role="list" aria-label={name}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {cards.map((t) => (
                    <BoardCard key={t.id} task={t} group={g} groups={groups} now={now} boardRef={boardRef}
                               unseen={unseen.has(t.id)} kept={kept.has(t.id)} showClient={showClient}
                               milestone={milestoneOf && !isMilestoneGroup(g) ? milestoneOf(t) : null}
                               menuOpen={menuFor === t.id} onMenu={(open) => setMenuFor(open ? t.id : null)}
                               onOpen={onOpen} onToggleDone={onToggleDone} onAssign={onAssign} onRowMenu={onRowMenu}
                               canDrop={movable ? canDrop : undefined} onMove={movable ? onMove : undefined} />
                  ))}
                </AnimatePresence>
                {g.add && onAdd ? (
                  /* (D10) "Add a to-do" where a column ends — quiet (secondary words, primary under the pointer); it starts one already set to the
                     column's day, client or milestone (the host's preset, task-groups.ts `add`) */
                  /* (the consistency round 2026-11-25 — R10, REG-6356) one name for the create: "New to-do" */
                  <button type="button" className={styles.add} onClick={() => onAdd(g)} data-testid="task-board-add" aria-label={`New ${T.one} in ${name}`}>
                    <Icon name="add" size={20} />
                    <span>{`New ${T.one}`}</span>
                  </button>
                ) : null}
              </motion.div>
            </section>
          )
        })}
      </motion.div>
      {/* The Leads board's edge pagers (user 2026-08-29): a mouse pages the board by whole columns when they don't fit (a studio's clients) */}
      <div className={styles.pagers}>
        <ScrollPagers scrollRef={boardRef} fades={false} step={(w) => Math.max(COLUMN_STEP, Math.floor((w * 0.7) / COLUMN_STEP) * COLUMN_STEP)} labels={['Scroll columns left', 'Scroll columns right']} />
      </div>
    </div>
  )
}

function BoardCard({ task, group, groups, now, boardRef, unseen, kept, showClient, milestone, menuOpen, onMenu, onOpen, onToggleDone, onAssign, onRowMenu, canDrop, onMove }: {
  task: TaskRow
  group: TaskGroup
  groups: readonly TaskGroup[]
  now: number
  boardRef: RefObject<HTMLDivElement | null>
  unseen: boolean
  kept: boolean
  showClient: boolean
  milestone: string | null
  menuOpen: boolean
  onMenu: (open: boolean) => void
  onOpen: (task: TaskRow) => void
  onToggleDone: (task: TaskRow) => void
  onAssign: (task: TaskRow, anchor: HTMLElement) => void
  onRowMenu: (task: TaskRow, action: TaskRowAction) => void
  canDrop?: (task: TaskRow, to: TaskGroup) => boolean
  onMove?: (task: TaskRow, to: TaskGroup, anchor: HTMLElement) => void
}) {
  const T = wordsFor('todo')
  const cardEl = useRef<HTMLDivElement>(null)
  const kebab = useRef<HTMLSpanElement>(null)
  const [picking, startPicking] = usePicking()
  const [sub, setSub] = useState<'move' | null>(null)
  const level = useRef<HTMLDivElement>(null)
  const chip = dueChip(task.dueAt, task.done, now)
  const client = showClient ? cardClientOf(task) : null
  const outside = outsideOf(task)
  const faces = task.assignees.slice(0, outside ? FACES - 1 : FACES)
  const more = task.assignees.length - faces.length
  const people = task.assignees.length > 0 || !!outside
  const names = [...task.assignees.map((m) => m.name), ...(outside ? [outside.name] : [])].join(', ')
  const choices = canDrop && onMove ? moveChoices(task, groups, group.key, canDrop) : []

  const closeMenu = useCallback(() => { setSub(null); onMenu(false) }, [onMenu])
  const pick = (action: TaskRowAction) => () => { closeMenu(); onRowMenu(task, action) }
  /* the level just opened takes the keyboard's focus — Move to… on the column the card is in (the menus' checked-row rule, surface.ts), the main
     level back on its first row */
  const wasSub = useRef(sub)
  useEffect(() => {
    const was = wasSub.current
    wasSub.current = sub
    const el = level.current
    if (was === sub || !el || !menuOpen) return   // the menu's own opening focuses its first row (PortalMenu); a closing one hands focus back
    const row = (sub ? el.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]') : null) ?? el.querySelector<HTMLElement>('[role="menuitem"], [role="menuitemradio"]')
    row?.focus({ preventScroll: true })
  }, [sub, menuOpen])

  // ---- Drag: the house lift (components/om/use-lift-drag.ts — the clone that follows the pointer, the slot that dims, the edges, Escape, the
  // settle); this card keeps its rules: a mouse or a pen only — a finger pans the board and moves a card through ⋮ › Move to… — the columns it
  // may go to, and the hand-over to the host.
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearHold = () => { if (hold.current) { clearTimeout(hold.current); hold.current = null } }

  const columns = () => Array.from(boardRef.current?.querySelectorAll<HTMLElement>('[data-group]') ?? [])
  const groupAt = (x: number, y: number): TaskGroup | null => {
    for (const col of columns()) {
      const r = col.getBoundingClientRect()
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return groups.find((g) => g.key === col.dataset.group) ?? null
    }
    return null
  }
  /** Rings the column under the pointer when the card may go there, dims every column it may not (its own stays as it is). */
  const highlight = (over: TaskGroup | null, clear = false) => {
    for (const col of columns()) {
      const key = col.dataset.group
      const g = groups.find((x) => x.key === key)
      const blocked = !clear && !!g && key !== group.key && !!canDrop && !canDrop(task, g)
      col.dataset.drop = blocked ? 'blocked' : !clear && over && key === over.key && key !== group.key ? 'true' : 'false'
    }
  }
  /* Auto-scroll the board sideways and the pointed column's cards up and down while the pointer sits near an edge. */
  const autoScroll = (px: number, py: number) => {
    const root = boardRef.current
    if (!root) return
    const b = root.getBoundingClientRect()
    if (px > b.right - EDGE_ZONE) root.scrollLeft += edgeStep(b.right - px)
    else if (px < b.left + EDGE_ZONE) root.scrollLeft -= edgeStep(px - b.left)
    const over = groupAt(px, py)
    highlight(over)
    const body = over ? root.querySelector<HTMLElement>(`[data-group="${CSS.escape(over.key)}"] [data-col-body]`) : null
    if (body) {
      const r = body.getBoundingClientRect()
      if (py > r.bottom - EDGE_ZONE) body.scrollTop += edgeStep(r.bottom - py)
      else if (py < r.top + EDGE_ZONE) body.scrollTop -= edgeStep(py - r.top)
    }
  }
  const drag = useLiftDrag<string>({
    canStart: (e) => {
      if (!canDrop || !onMove || e.button !== 0) return false   // (round 19 · CODE-09 · 11) a finger reaches the hook: it lifts only on a 500 ms hold, a pan stays the board's scroll
      const control = (e.target as HTMLElement).closest('button, a, input, [role="menu"], [role="dialog"]')
      return !control || control.hasAttribute('data-drag-ok')   // the ring, the faces, the ⋮ and their menus don't lift the card; the title does
    },
    source: () => cardEl.current,
    dress: (ghost) => {
      for (const a of ['id', 'data-lifted', 'data-kb-row', 'data-kb-id', 'data-testid']) ghost.removeAttribute(a)
      ghost.querySelectorAll('[data-testid], [id]').forEach((n) => { n.removeAttribute('data-testid'); n.removeAttribute('id') })
      ghost.setAttribute('aria-hidden', 'true')
      ghost.classList.add(...(styles.ghost ?? '').split(/\s+/).filter(Boolean))   // a composed class is two names (ours + the Leads board's)
    },
    onLift: () => {
      if (menuOpen) closeMenu()
      highlight(null)   // dims the columns this card can't go to
    },
    onMove: (x, y) => highlight(groupAt(x, y)),
    onFrame: autoScroll,
    onEnd: () => highlight(null, true),
    onDrop: (x, y) => {
      const to = groupAt(x, y)
      if (!to || to.key === group.key || !canDrop?.(task, to)) return 'settle'   // its own column, nowhere — or a column it may not go to (dimmed while it was lifted)
      return handOver(to) ? 'hold' : 'settle'
    },
    onSettled: clearHold,
  })
  /** Put the clone back onto the card's slot (measured live, so it is right after an auto-scroll). */
  const springBack = () => { clearHold(); drag.putBack() }
  /** A drop the host takes: the clone holds there, dimmed, until the card lands (see HOLD_MS). */
  const handOver = (to: TaskGroup): boolean => {
    const el = cardEl.current
    if (!el || !onMove) return false
    const asked = document.querySelectorAll('[role="dialog"]').length
    onMove(task, to, el)
    /* the host asked something beside the card (the date picker for Next 7 days / Later): the card comes back to sit beside it */
    requestAnimationFrame(() => requestAnimationFrame(() => { if (drag.held() && document.querySelectorAll('[role="dialog"]').length > asked) springBack() }))
    clearHold()
    hold.current = setTimeout(() => { if (drag.held()) springBack() }, HOLD_MS)
    return true
  }
  // leaving the board (the card moved to another column) takes the clone with it (the hook) and the timer (here)
  useEffect(() => () => clearHold(), [])
  /* the card landed without leaving its column (a date in the same group, or the host moved it back): the clone gives way */
  const landing = `${task.dueAt?.getTime() ?? ''}|${task.milestoneId ?? ''}|${group.key}`
  useEffect(() => { if (drag.held()) springBack() }, [landing])   // eslint-disable-line react-hooks/exhaustive-deps -- springBack reads refs

  /** A press anywhere on the card opens it — but its own controls (ring, title, faces, person_add, ⋮ and its menu) keep their presses. */
  const press = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, [role="menu"], [role="dialog"]')) return
    onOpen(task)
  }
  const assign = (anchor: HTMLElement) => { startPicking(); onAssign(task, anchor) }

  return (
    <motion.div
      ref={cardEl}
      layoutId={task.id}
      transition={spring.settle}
      className={styles.card}
      role="listitem"
      data-kb-row data-kb-id={task.id} data-testid="task-board-card"
      data-unseen={unseen || undefined}
      data-done={task.done || undefined}
      data-kept={kept || undefined}
      data-lifted={drag.lifted !== null || undefined}
      data-active={menuOpen || picking || undefined}
      data-movable={canDrop && onMove ? '' : undefined}
      onClick={press}
      {...drag.press(task.id)}
    >
      <div className={styles.cardData}>
        {client ? (
          /* (D10) the client first, the record after it — the list's For cell, on one line */
          <span className={styles.context} data-testid="task-board-client">
            <span className={styles.contextIcon}><Icon name={client.icon} size={16} weight={300} /></span>
            <Tooltip label={client.words} whenCut><span className={styles.contextText}>{client.words}</span></Tooltip>
          </span>
        ) : null}
        {milestone ? (
          /* a project's to-do on a column that isn't its milestone: the milestone it sits in */
          <span className={styles.context} data-testid="task-board-milestone">
            <span className={styles.contextIcon}><Icon name="flag" size={16} weight={300} /></span>
            <Tooltip label={milestone} whenCut><span className={styles.contextText}>{milestone}</span></Tooltip>
          </span>
        ) : null}
        <div className={styles.titleRow}>
          <Tooltip label={task.done ? 'Reopen' : 'Mark as done'}>
            <button type="button" className={styles.ring} data-done={task.done || undefined} aria-pressed={task.done}
                    aria-label={task.done ? `Reopen ${task.title}` : `Mark ${task.title} as completed`}
                    onClick={() => onToggleDone(task)} data-testid="task-board-ring">
              {/* (D8) the check pops in when it is ticked here — keyed, so it plays once, as it lands */}
              <span key={task.done ? 'done' : 'open'} className={styles.ringGlyph} data-pop={(kept && task.done) || undefined}>
                <Icon name={task.done ? 'check_circle' : 'radio_button_unchecked'} size={24} weight={300} fill={task.done} />
              </span>
            </button>
          </Tooltip>
          <button type="button" className={styles.title} data-unseen={unseen || undefined} data-kb-open data-drag-ok
                  onClick={() => onOpen(task)} aria-label={`Open ${task.title}`} data-testid="task-board-title">
            <span className={styles.titleText}>{task.title}</span>
          </button>
        </div>
      </div>
      <div className={styles.foot}>
        {chip ? (
          /* (D7 · D10) the day as people say it — "Today · 10:00 AM", "Tomorrow · 5:00 PM", "Sun 15 Nov · 10:00 AM · overdue" in red; the full
             date on hover */
          <Tooltip label={task.dueAt ? displayDue(task.dueAt) : chip.text}>
            <span className={styles.due} data-tone={chip.tone} data-testid="task-board-due">{dueWordsIn(chip.text, group.key)}{dueWordsIn(chip.text, group.key) !== chip.text ? <span className="visually-hidden"> · overdue</span> : null}</span>
          </Tooltip>
        ) : <span />}
        <span className={styles.who}>
          {people ? (
            <button type="button" className={styles.faces} aria-label={`Members of ${task.title}: ${names} — change`}
                    onClick={(e) => assign(e.currentTarget)} data-testid="task-board-faces">
              {faces.map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={24} />)}
              {outside ? <OutsideBadge o={outside} /> : null}
              {more > 0 ? <span className={styles.plusBox}>+{more}</span> : null}
            </button>
          ) : null}
          {/* Nobody on it: the members' own grey person_add, at rest — a state. Someone on it: the person_add beside the faces, under the pointer,
              on focus and while the Assign card is open (always under a finger). */}
          <span className={styles.assign} data-alone={!people || undefined}>
            <Tooltip label="Assign members">
              <IconButton icon="person_add" variant={people ? 'primary' : 'secondary'} size={24} label={`Assign members to ${task.title}`}
                          onClick={(e) => assign(e.currentTarget)} data-testid="task-board-assign" />
            </Tooltip>
          </span>
        </span>
      </div>
      <span className={styles.menu} ref={kebab} data-open={menuOpen || undefined}>
        <Tooltip label="More actions" disabled={menuOpen}>
          <IconButton icon="more_vert" variant="bare" size={24} label={`More actions for ${task.title}`} aria-haspopup="menu" aria-expanded={menuOpen}
                      onClick={() => (menuOpen ? closeMenu() : onMenu(true))} data-testid="task-board-menu" />
        </Tooltip>
        <PortalMenu open={menuOpen} anchor={kebab} onClose={closeMenu} align="right" width={MENU_WIDTH.standard} role="menu" sheetTitle={task.title}>
          <div ref={level}>
            {sub === 'move' ? (
              <>
                <DropdownItem onSelect={() => setSub(null)}><span className={styles.menuIcon}><Icon name="chevron_left" size={20} /></span>Move to</DropdownItem>
                {choices.map(({ group: g, here }) => (
                  <DropdownItem key={g.key} role="menuitemradio" checked={here} selected={here} testId="task-board-move-to"
                                help={g.sub ?? undefined}
                                onSelect={() => { closeMenu(); const el = cardEl.current; if (!here && el && onMove) onMove(task, g, el) }}>
                    {g.label || T.Many}
                  </DropdownItem>
                ))}
              </>
            ) : (
              <>
                {/* the list's ⋮ (tasks-table.tsx), on a card: Edit opens the to-do as a press on the card does */}
                <DropdownItem onSelect={() => { closeMenu(); onOpen(task) }} testId="task-board-edit">Edit</DropdownItem>
                {task.done ? null : <DropdownItem onSelect={pick('complete')}>Mark as done</DropdownItem>}
                {/* (D10) a keyboard's and a finger's drag: the columns this card may go to, the one it is in ticked */}
                {choices.length ? (
                  <DropdownItem submenu onSelect={() => setSub('move')} testId="task-board-move">
                    Move to…<span className={styles.menuTrail}><Icon name="chevron_right" size={20} /></span>
                  </DropdownItem>
                ) : null}
                <DropdownItem onSelect={pick('rename')}>Rename</DropdownItem>
                {outside?.phone ? <DropdownItem onSelect={pick('send-outside')} help={`Opens WhatsApp with the ${T.one} for ${outside.name}`}>Send on WhatsApp</DropdownItem> : null}
                <DropdownItem onSelect={pick('template')}>Save as template</DropdownItem>
                <DropdownItem onSelect={pick('duplicate')}>Duplicate</DropdownItem>
                <DropdownItem tone="danger" onSelect={pick('delete')}>Delete</DropdownItem>
              </>
            )}
          </div>
        </PortalMenu>
      </span>
    </motion.div>
  )
}
