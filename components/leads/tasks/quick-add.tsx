'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from '@/components/ds'
import { Avatar } from '@/components/om/avatar'
import { Icon } from '@/components/om/icon'
import { Sheet, useSheetLayout } from '@/components/om/sheet'
import { FootStart } from '@/components/om/dialog'
import type { Member } from '@/lib/db/schema'
import { DuePresetChips } from './due-presets'
import styles from './quick-add.module.css'
import { BLANK_TASK_TITLE, taskTitleOf } from '@/lib/leads/task-title'   // (the pending calls build 2026-11-03 — card v1-blank-task)
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word

/** The pill's words for the new task's members: "Dane", "Dane +1", or "Assign" while nobody is on it. */
export function whoWords(members: Member[]): string {
  if (!members.length) return 'Assign'
  const first = members[0]!.name.split(/\s+/)[0] ?? members[0]!.name
  return members.length > 1 ? `${first} +${members.length - 1}` : first
}

/**
 * (Leads on the move, L4 — P-10 · C-06 · C-20 · C-08) Add a task on a phone or a touch tablet: one docked row — "Add a task…" at 16 — and, once
 * it is in use, the due presets (Tomorrow 10:00 · In 3 days · Next week · Pick a day) and who it is for, in the same row of chips. Enter or Add
 * saves it with its day and its members and keeps the field for the next one (REG-257's chain); Esc lets it go. "Call back tomorrow at 10" is
 * a title and one tap. The desk keeps its inline add row (frame 194). The members start as the lead's (T4); the pill opens the Assign sheet.
 * On the rail's Tasks page the lead's pill rides in the same row (`lead`). The right end of the row stays clear for the Maison AI button
 * when it rests there (C-08), so neither covers the other.
 * (Dane's Tasks review, 2026-10-27 — merged 2026-10-28) On a phone the docked row is one button that opens the house "New task" sheet; Add
 * there saves and closes it (the chain above stays on a touch tablet's inline row).
 */
export function QuickAddTask({ now, members, onAssign, onSubmit, lead, focusKey = 0, arrived = false, onIdle, startDue = null }: {
  now: number
  members: Member[]
  onAssign: (anchor: HTMLElement) => void
  onSubmit: (title: string, dueAt: Date | null) => void
  /** (REG-466) The rail page's Lead pill — General (the calm UI build 1-16; was Studio), or a lead / project. */
  lead?: ReactNode
  /** Bumped by the toolbar's Create New Task (and Create › Task): the caret lands in the field — on a phone, the New task sheet opens. */
  focusKey?: number
  /** The page opened with `?add=1` — its `focusKey` asks for the add as a press would (a phone's sheet opens; elsewhere the caret lands). */
  arrived?: boolean
  /** The row was let go (Esc) — the host's "adding" ends. */
  onIdle?: () => void
  /** (To-dos round 2, D4) A group head's "+ Add a to-do": the day the new to-do starts with (its group's — `addDueFor`), set with the
      `focusKey` that opens the add; the presets still change it. */
  startDue?: Date | null
}) {
  const [title, setTitle] = useState('')
  const [due, setDue] = useState<Date | null>(null)
  const [active, setActive] = useState(false)
  const T = wordsFor('todo')
  const field = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  /* (Dane's Tasks review, 2026-10-27) a phone: the docked bar is the way in, and the add happens in a bottom sheet over the dock — the
     title focused, the due presets, who and the lead under it, Add at its foot. The touch tablet (no dock) keeps the inline row. */
  const sheet = useSheetLayout({ sideways: false })   // (round 19, F-7) not sideways: the docked quick add is a ≤767 stylesheet; held sideways the inline row has the width
  const [sheetOpen, setSheetOpen] = useState(false)
  /* (Dane's Tasks review, merged 2026-10-28 — a fix on the way) an arrival with `?add=1` (a saved log's "Add tasks", the Dashboard's Your day)
     opens the sheet too, as it landed the caret in the docked row before the sheet: the arrival's key counts as unseen. Read once, at mount —
     the address drops `?add=1` (lead-tasks.tsx), so the list remounting later (a search that found nothing, cleared) never reopens it. */
  const [seenKey, setSeenKey] = useState(() => (arrived ? 0 : focusKey))
  if (focusKey !== seenKey) { setSeenKey(focusKey); setDue(startDue); if (sheet && focusKey) setSheetOpen(true) }   // Create New Task opens the sheet (render-phase adjust); (D4) a group's day comes with it
  const letGo = () => { setTitle(''); setDue(null); setActive(false); setSheetOpen(false); onIdle?.() }
  useEffect(() => {
    if (!focusKey || sheet) return
    /* the page may still be `inert` under its ghost (REG-708): try each frame for a moment, as the desk's add row does */
    let tries = 0, raf = 0
    const land = () => {
      const el = field.current
      if (!el) return
      el.focus()
      if (document.activeElement === el) { el.scrollIntoView({ block: 'nearest' }); return }
      if (tries++ < 120) raf = requestAnimationFrame(land)
    }
    land()
    return () => cancelAnimationFrame(raf)
  }, [focusKey, sheet])
  const open = active || title.trim() !== '' || due !== null
  const submit = () => {
    /* (the pending calls build 2026-11-03 — card v1-blank-task, REG-4894) an explicit Add — the sheet's Add, the row's Enter or Add — with nothing typed
       adds 1.0's "Follow up", the word the empty field shows; letting the row go (Esc, a tap away, the sheet's ✕) still adds nothing */
    const t = taskTitleOf(title)
    onSubmit(t, due)
    setTitle(''); setDue(null)
    if (sheet) { setSheetOpen(false); setActive(false); return }   // the sheet's Add saves and closes; the snackbar says it was added
    field.current?.focus()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); submit() }
    if (e.key === 'Escape') { if (sheet) return; e.preventDefault(); e.stopPropagation(); setTitle(''); setDue(null); setActive(false); field.current?.blur(); onIdle?.() }   // in the sheet Esc is the sheet's own (it closes)
  }
  const line = (
    <div className={styles.line}>
      <Icon name="add" size={24} className={styles.lead} />
      <input ref={field} className={styles.input} value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={onKeyDown} autoFocus={sheet}
             placeholder={sheet || open ? BLANK_TASK_TITLE : `Add ${T.a}…`} aria-label={`New ${T.one}`} enterKeyHint="done" autoComplete="off" data-testid="task-quick-input" />
      {!sheet && open ? <Button className={styles.add} onPress={submit} data-testid="task-quick-save">Add</Button> : null}
    </div>
  )
  const dues = <DuePresetChips value={due} onChange={(d) => { setDue(d); if (!sheet) field.current?.focus() }} now={now} scroll testId="task-quick-due" />
  const who = (
    <button type="button" className={styles.who} onClick={(e) => onAssign(e.currentTarget)} aria-haspopup="dialog"
            aria-label={members.length ? `Members of the new ${T.one}: ${members.map((m) => m.name).join(', ')} — change` : `Assign the new ${T.one}`} data-testid="task-quick-who">
      {members.length ? <Avatar name={members[0]!.name} color={members[0]!.color} size={24} tooltip={false} /> : <Icon name="person_add" size={20} />}
      <span>{whoWords(members)}</span>
      <Icon name="keyboard_arrow_down" size={20} />
    </button>
  )
  if (sheet) return (
    <>
      {/* (the phone pass 2026-11-29 — B3 · B7, REG-7268) a pinned foot: lane A's Maison AI rule rides the button above it (`data-page-foot`) */}
      {/* (r19 regression 2026-12-04 — Dane's Tasks review 2026-10-27, kept) the docked bar is the page's end: `data-page-foot-ends` tells the
          shell to keep no end room under it (app-shell.module.css), so at the page's end it rests on the screen's foot, no band below */}
      <div className={styles.quick} data-testid="task-quick-add" data-page-foot="" data-page-foot-ends="">
        <button type="button" className={styles.rest} onClick={() => setSheetOpen(true)} aria-haspopup="dialog" data-testid="task-quick-open">
          <Icon name="add" size={24} className={styles.lead} />
          <span className={styles.restWords}>{`Add ${T.a}…`}</span>
        </button>
      </div>
      {/* (Dane's Tasks review, 2026-10-27) the title and one row of due presets that swipes sideways; who and the lead ride the foot, left, with Add */}
      <Sheet open={sheetOpen} onClose={letGo} title={`New ${T.one}`} bodyClassName={styles.sheetBody}
             footer={<>
               <FootStart><span className={styles.sheetPicks}>{who}{lead}</span></FootStart>
               <Button onPress={submit} data-testid="task-quick-save">Add</Button>
             </>}>
        <div className={styles.sheetForm} data-task-sheet="">{line}<div className={styles.opts} data-testid="task-quick-opts">{dues}</div></div>
      </Sheet>
    </>
  )
  return (
    <div ref={box} className={styles.quick} data-open={open || undefined} data-testid="task-quick-add" data-page-foot="" data-page-foot-ends=""
         onFocus={() => setActive(true)}
         onBlur={(e) => {
           if (e.relatedTarget instanceof Node && box.current?.contains(e.relatedTarget)) return
           setActive(false)
         }}>
      {line}
      <div className={styles.opts} data-testid="task-quick-opts">{dues}{who}{lead}</div>
    </div>
  )
}
