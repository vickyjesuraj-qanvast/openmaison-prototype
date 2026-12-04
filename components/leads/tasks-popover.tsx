'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '@/components/ds'
import { Icon } from '@/components/om/icon'
import { Tooltip } from '@/components/om/tooltip'
import { TextField } from '@/components/om/text-field'
import { anchoredSurface, duration, ease } from '@/lib/motion'
import { displayDue, isOverdue, phoneLocal } from '@/lib/format'
import { DatePicker, focusDatePicker } from '@/components/om/date-picker'
import { Sheet, useSheetLayout } from '@/components/om/sheet'
import { FootStart, SurfaceFoot, SurfaceHead } from '@/components/om/dialog'
import type { LeadRow, LeadRowTask } from '@/lib/leads/queries'
import type { LeadTask } from '@/lib/db/schema'
import { Chips } from '@/components/om/chips'
import { TOUCH_TABLET, useMediaQuery } from '@/lib/breakpoint'
import { DUE_PRESETS, presetDue, type DuePreset } from '@/lib/leads/quick-due'
import styles from './tasks-popover.module.css'
import { BLANK_TASK_TITLE, taskTitleOf } from '@/lib/leads/task-title'   // (the pending calls build 2026-11-03 — card v1-blank-task)
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { dueChip } from '@/components/leads/tasks/task-card-words'   // (the to-do consistency round 2026-11-20 — K1) the To-dos list's due words
import { TodoFaces } from '@/components/leads/tasks/todo-line'   // (round 6 2026-11-22 — the to-do consistency round's held #13) who it is for, as faces
import { outsideOf } from '@/lib/leads/outside'
import { stageLabel } from '@/lib/leads/enums'   // (Vicky's pending calls 2026-11-25, R10-6) "On hold" on screen

export type TasksPos = { top: number; left: number; seq: number }

function TaskRow({
  task, now, done, onToggle, onOpen, onSetDue,
}: {
  task: LeadRowTask
  now: number
  /** (UAT round 2026-11-02 — row 388) ticked in this opening of the popover: it stays in the list, ticked and struck, and a second press reopens it */
  done: boolean
  onToggle: (task: LeadRowTask) => void
  onOpen: (task: LeadTask) => void
  onSetDue: (task: LeadTask, due: Date) => Promise<boolean>
}) {
  // Dates are never typed (REG-119): the "Set due date" link is the read-only trigger for the Material picker.
  const [pickerOpen, setPickerOpen] = useState(false)
  const dueRef = useRef<HTMLButtonElement>(null)
  // Optimistic due date: shown immediately, replaced by the server value.
  const [pendingDue, setPendingDue] = useState<Date | null>(null)
  const committing = useRef(false)

  const due = task.dueAt ?? pendingDue
  const overdue = !done && isOverdue(due, now)   // (row 388) a ticked task is no longer late
  /* (the to-do consistency round 2026-11-20 — #9 · K1) the due in the To-dos list's words (`dueChip`: "Today · 4:30 PM", "Tomorrow · 10:00 AM",
     "Mon 23 Nov · 10:00 AM", "Thu 19 Nov · 10:00 AM · overdue" in red words; a ticked one's day quiet) — no "(Overdue)", no amber "Due today" (the
     standard has no amber); the full day and year one hover away (`displayDue`, the house Tooltip) */
  const chip = dueChip(due, done, now)

  const commitDate = async (d: Date) => {
    if (committing.current) return
    committing.current = true
    setPickerOpen(false)
    setPendingDue(d)
    const ok = await onSetDue(task, d)
    committing.current = false
    if (!ok) setPendingDue(null)
  }

  return (
    <motion.div
      layout
      className={styles.row}
      data-overdue={overdue || undefined}
      data-done={done || undefined}
      data-task-id={task.id}
      /* (REG-328) The card itself opens the task; a press on one of its own controls — the radio, Set due date, the chevron —
         or inside the date picker is theirs. Keyboard users keep the chevron button, so the card takes no tab stop of its own. */
      onClick={(e) => { const t = e.target as HTMLElement; if (t.closest('button, a') || !e.currentTarget.contains(t)) return; onOpen(task) }}   /* the date picker is portalled: its presses reach here through React but sit outside the card */
      initial={false}
      exit={{ opacity: 0, height: 0, transition: { duration: duration.step, ease: ease.standard } }}
    >
      {/* (UAT round 2026-11-02 — row 388) the tick toggles: a ticked task stays here, struck, until the popover closes, and its press reopens it —
          the Tasks tab's ring (aria-pressed), its words and the snackbar's Undo (the host's `useTaskTick`) */}
      <Tooltip label={done ? `Reopen "${task.title}"` : `Complete "${task.title}"`}>
        <button type="button" className={styles.radio} data-done={done || undefined} aria-pressed={done}
                aria-label={done ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
                onClick={() => onToggle(task)} data-testid="tasks-pop-tick">
          <Icon name={done ? 'check_circle' : 'radio_button_unchecked'} size={20} weight={300} fill={done} />
        </button>
      </Tooltip>
      <span className={styles.rowMain}>
        <span className={styles.rowTitle} data-done={done || undefined}>{task.title}</span>
        {due && chip ? (
          <span className={styles.rowMeta} data-testid="tasks-pop-due">
            {/* (the to-do consistency round 2026-11-20 — #9 · K6) "General" is every to-do that says nothing else — it went; any other kind
                ("Follow-up", "Call") stays the line's first word */}
            {task.kind && task.kind !== 'General' ? <>{task.kind}<span data-dot>·</span></> : null}
            {/* (Dane UAT 5.13 · 5.05) the due's day, and its time when it has one — as the To-dos list says it */}
            <Tooltip label={displayDue(due)}>
              <span data-due data-tone={chip.tone === 'late' ? 'late' : undefined}>{chip.text}</span>
            </Tooltip>
          </span>
        ) : (
          <button ref={dueRef} type="button" className={styles.setDue}
                  aria-haspopup="dialog" aria-expanded={pickerOpen}
                  onClick={() => setPickerOpen((o) => !o)}
                  onKeyDown={(e) => { if (e.key === 'ArrowDown' && pickerOpen) { e.preventDefault(); focusDatePicker() } /* keyboard: hand focus to the calendar */ }}>
            <Icon name="calendar_add_on" size={16} />
            Set due date
          </button>
        )}
        {/* Material date picker (789:84100) anchored to the link; mounted once so open→closed animates. Picking a day is the only way to set a date — it commits at once. */}
        <DatePicker open={pickerOpen} anchorRef={dueRef} value={due} today={new Date(now)} label="Due date"
                    onSelect={(d) => { void commitDate(d) }} onClose={() => setPickerOpen(false)} />
      </span>
      {/* (round 6 2026-11-22 — the to-do consistency round's held #13) who it is for, at the row's end as the To-dos list and every to-do line draw
          them (TodoFaces: two faces then "+n", the outside person's badge, the names one hover away); the mock's ring and look kept (779:24722) */}
      <TodoFaces members={task.faces} outside={outsideOf(task)} />
      <Tooltip label={`Open "${task.title}"`}>
        <button type="button" className={`${styles.chev} ${styles.chevBtn}`} aria-label={`Open "${task.title}"`} onClick={() => onOpen(task)}>
          <Icon name="keyboard_arrow_right" size={20} />
        </button>
      </Tooltip>
    </motion.div>
  )
}

export function TasksPopover({
  lead, pos, anchor = null, now, onClose, onAddTask, onToggleTask, onSetDue, onOpenTask,
}: {
  lead: LeadRow | null
  pos: TasksPos | null
  now: number
  /** The task box / Add task link that opened it — a press there toggles instead of close-then-reopen (REG-136). */
  anchor?: HTMLElement | null
  onClose: () => void
  /** Each mutation resolves true on success, false on failure (caller shows the snackbar). (Leads on the move, A-09) `dueAt`: a finger's
   *  composer sets the due in the same press — a preset or a picked day; null when none was chosen. */
  onAddTask: (lead: LeadRow, title: string, dueAt?: Date | null) => Promise<boolean>
  /** (UAT round 2026-11-02 — row 388) Complete (`done` true) or reopen a task — the host's `useTaskTick`, with its snackbar and Undo. */
  onToggleTask: (lead: LeadRow, task: LeadTask, done: boolean) => Promise<boolean>
  onSetDue: (lead: LeadRow, task: LeadTask, due: Date) => Promise<boolean>
  onOpenTask: (task: LeadTask) => void
}) {
  const open = lead !== null && pos !== null
  const sheet = useSheetLayout()
  const T = wordsFor('todo')
  const ref = useRef<HTMLDivElement>(null)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)
  /* (UAT round 2026-11-02 — row 388) The tasks ticked in this opening: they stay in their place, ticked, until the popover closes — the lead's
     own list holds open tasks only, so a ticked one would leave it the moment the server answered and could never be unticked. `gone` = the
     server's list no longer has it (it is done there); one that comes back after that was reopened elsewhere (the snackbar's Undo) and leaves this
     set. `reopening` = a second press is on its way: it shows open until the list has it again. */
  const [ticked, setTicked] = useState<Map<string, { task: LeadRowTask; index: number; gone: boolean; reopening: boolean }>>(() => new Map())
  const busy = useRef<Set<string>>(new Set())
  const [wasOpen, setWasOpen] = useState(false)
  const savingRef = useRef(false)
  /* (Leads on the move, L3 — P-05 · A-09) A finger's composer takes the due in the same press: Tomorrow 10:00 AM · In 3 days · Next week · Pick a
     day (the house Chips; the picked one again lets go). A mouse keeps the mock's one field. */
  const touch = useMediaQuery(TOUCH_TABLET)
  const finger = sheet || touch
  const [preset, setPreset] = useState<DuePreset | 'pick' | null>(null)
  const [due, setDue] = useState<Date | null>(null)
  const [dayOpen, setDayOpen] = useState(false)
  const pickRef = useRef<HTMLDivElement>(null)

  if (open !== wasOpen) {
    setWasOpen(open)
    // A lead with no tasks shows "+ Add task" in the cell, so opening the popover IS the add intent — start composing
    // instead of making the user press Add Task again inside it (user 2026-08-31). With tasks, the list comes first.
    if (open) { setAdding(lead !== null && lead.tasks.length === 0); setDraft(''); setSaving(false); setTicked(new Map()); setPreset(null); setDue(null); setDayOpen(false) }
  }

  useEffect(() => {
    if (open) savingRef.current = false
  }, [open])

  useEffect(() => {
    if (!open || sheet) return   // ≤767 the Sheet owns Esc and its own scrim press (REG-353)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      // Layer policy: an add-area with words typed in it is the topmost layer — Esc mirrors Cancel and keeps the popover; (round 19 · LD-M5) an empty composer is no layer: Esc closes the popover.
      if (adding && draft.trim() !== '') { setAdding(false); setDraft('') } else onClose()
    }
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (anchor && anchor.contains(t)) return          // the trigger's own click toggles (REG-136)
      if (t instanceof Element && t.closest('#om-date-picker')) return   // the due-date picker portals to body — a press inside it is not outside
      if (ref.current && !ref.current.contains(t)) onClose()
    }
    // Scrolling does not close it: the workspace follow effect keeps it on its cell (REG-129).
    document.addEventListener('keydown', onKey)
    const t = setTimeout(() => document.addEventListener('pointerdown', onDown, true), 0)   // capture: DS (React Aria) buttons stop pointerdown propagation (REG-153)
    return () => {
      document.removeEventListener('keydown', onKey)
      clearTimeout(t)
      document.removeEventListener('pointerdown', onDown, true)
    }
  }, [open, adding, draft, onClose, anchor, sheet])

  const save = async () => {
    if (!lead || savingRef.current) return
    savingRef.current = true
    setSaving(true)
    /* (the pending calls build 2026-11-03 — card v1-blank-task, REG-4894; 1.0's c49cd85df) Save with nothing typed adds "Follow up" — the word the field shows */
    const ok = await onAddTask(lead, taskTitleOf(draft), finger ? due : null)
    setSaving(false)
    savingRef.current = false
    // Failure keeps the draft in place for a retry.
    if (ok) { setAdding(false); setDraft(''); setPreset(null); setDue(null) }
  }
  const pickPreset = (v: string) => {
    if (v === preset) { setPreset(null); setDue(null); setDayOpen(false); return }   // the picked chip again lets go
    if (v === 'pick') { setPreset('pick'); setDayOpen(true); return }
    setPreset(v as DuePreset); setDue(presetDue(v as DuePreset, now)); setDayOpen(false)
  }
  /* (A-09) the due chips under the field — a finger's composer only */
  const dueRow = finger ? (
    <div className={styles.dueRow} ref={pickRef} data-testid="task-due-presets">
      <Chips label="Due" options={[...DUE_PRESETS.map((p) => ({ value: p.key, label: p.label })), { value: 'pick', label: 'Pick a day' }]} value={preset} onChange={pickPreset} />
      {due ? <span className={styles.dueLine} data-testid="task-due-line">Due {displayDue(due)}</span> : null}
      <DatePicker open={dayOpen} anchorRef={pickRef} value={preset === 'pick' ? due : null} today={new Date(now)} label="Due date"
                  onSelect={(d) => { setDue(d); setPreset('pick'); setDayOpen(false) }} onClose={() => { setDayOpen(false); if (preset === 'pick' && !due) setPreset(null) }} />
    </div>
  ) : null

  /* (row 388) the ticked set follows the lead's list (render-phase adjust): a ticked task the list dropped is `gone`; a gone one the list has again
     was reopened elsewhere; a reopening one the list has again is settled */
  if (lead && ticked.size) {
    const next = new Map(ticked)
    let moved = false
    for (const [id, e] of ticked) {
      const listed = lead.tasks.some((t) => t.id === id)
      if ((e.reopening || e.gone) && listed) { next.delete(id); moved = true }
      else if (!e.reopening && !e.gone && !listed) { next.set(id, { ...e, gone: true }); moved = true }
    }
    if (moved) setTicked(next)
  }
  const toggle = async (task: LeadRowTask) => {
    if (!lead || busy.current.has(task.id)) return
    const was = ticked.get(task.id)
    const done = !was || was.reopening
    busy.current.add(task.id)
    setTicked((m) => { const n = new Map(m); n.set(task.id, done ? { task, index: Math.max(0, lead.tasks.findIndex((t) => t.id === task.id)), gone: was?.gone ?? false, reopening: false } : { ...was!, reopening: true }); return n })
    const ok = await onToggleTask(lead, task, done)
    busy.current.delete(task.id)
    if (!ok) setTicked((m) => { const n = new Map(m); if (was) n.set(task.id, was); else n.delete(task.id); return n })   // refused: as it was
  }
  /* the rows: the lead's open tasks, with the ticked ones the list already dropped put back in their place */
  const rows: LeadRowTask[] = lead ? (() => {
    const out = [...lead.tasks]
    const back = [...ticked.values()].filter((e) => !out.some((t) => t.id === e.task.id)).sort((a, b) => a.index - b.index)
    for (const e of back) out.splice(Math.min(e.index, out.length), 0, e.task)
    return out
  })() : []
  const isDone = (id: string) => { const e = ticked.get(id); return !!e && !e.reopening }
  const openCount = rows.filter((t) => !isDone(t.id)).length

  const inner = lead ? (
    <div className={styles.body}>
      {/* (round 19 · LD-28) an empty list says it once — the empty line below, no "· 0" head over it */}
      {rows.length > 0 ? <span className={styles.sectionLabel}>{`Open ${T.many} `}<span data-dot>·</span> <span>{openCount}</span></span> : null}
      <div className={styles.list}>
        <AnimatePresence initial={false}>
          {rows.map((t) => (
            <TaskRow key={t.id} task={t} now={now} done={isDone(t.id)}
                     onToggle={(task) => { void toggle(task) }}
                     onOpen={onOpenTask}
                     onSetDue={(task, d) => onSetDue(lead, task, d)} />
          ))}
        </AnimatePresence>
        {rows.length === 0 ? (
          <span className={styles.empty}>{`No open ${T.many} yet.`}</span>
        ) : null}
      </div>
    </div>
  ) : null

  /* (REG-353) ≤767 this is the canvas' "Open tasks" bottom sheet (1i): the lead names the heading, the rows and the
     composer are unchanged, and Add Task is the sheet's pinned action row. */
  if (sheet) {
    return (
      <Sheet open={open} onClose={onClose} title={lead?.name} subtitle={lead ? `${phoneLocal(lead.phone)} · Current stage: ${stageLabel(lead.stage)}` : undefined}
             footer={adding ? null : <Button onPress={() => setAdding(true)}>{`Add ${T.one}`}</Button>}>
        {inner}
        {adding ? (
          <div className={styles.addArea}
               onKeyDown={(e) => { if (e.key === 'Enter' && !saving && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); void save() } }}>
            <TextField label={`Describe your ${T.one}`} placeholder={BLANK_TASK_TITLE} value={draft} onChange={setDraft} trailingIcon={null} autoFocus />
            {dueRow}
            <div className={styles.addBtns}>
              <Button variant="secondary" onPress={() => { setAdding(false); setDraft(''); setPreset(null); setDue(null) }} isDisabled={saving}>Cancel</Button>
              <Button onPress={() => { void save() }} isDisabled={saving}>Save</Button>
            </div>
          </div>
        ) : null}
      </Sheet>
    )
  }

  return (
    <AnimatePresence>
      {open && lead && pos ? (
        <motion.div
          key={pos.seq}
          ref={ref}
          className={styles.pop}
          style={{ top: pos.top, left: pos.left, transformOrigin: 'top left' }}
          variants={anchoredSurface} initial="initial" animate="animate" exit="exit"
          role="dialog" aria-label={`${T.Many} for ${lead.name}`}
        >
          {/* (REG-725) the house head and foot (components/om/dialog.tsx): the 64 head with its rule inside and the outlined close; the
              foot's top rule, Add Task on its left as the mock draws it (779:24722). The composer below keeps its own row. */}
          <SurfaceHead title={T.Many} onClose={onClose} />
          {inner}
          {adding ? (
            <div className={styles.addArea}
                 onKeyDown={(e) => { if (e.key === 'Enter' && !saving && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); void save() } }}>
              {/* The composer always opens focused — it only exists because the user asked to write something. */}
              <TextField label={`Describe your ${T.one}`} placeholder={BLANK_TASK_TITLE} value={draft} onChange={setDraft} trailingIcon={null} autoFocus />
              {dueRow}
              <div className={styles.addBtns}>
                <Button variant="secondary" onPress={() => { setAdding(false); setDraft(''); setPreset(null); setDue(null) }} isDisabled={saving}>Cancel</Button>
                <Button onPress={() => { void save() }} isDisabled={saving}>Save</Button>
              </div>
            </div>
          ) : (
            <SurfaceFoot>
              <FootStart><Button onPress={() => setAdding(true)}>{`Add ${T.one}`}</Button></FootStart>
            </SurfaceFoot>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
