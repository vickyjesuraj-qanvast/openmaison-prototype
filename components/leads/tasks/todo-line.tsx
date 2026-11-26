'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { Avatar } from '@/components/om/avatar'
import { Icon } from '@/components/om/icon'
import { IconButton } from '@/components/om/icon-button'
import { Tooltip } from '@/components/om/tooltip'
import { displayDue } from '@/lib/format'
import type { Outside } from '@/lib/leads/outside'
import { BLANK_TASK_TITLE, taskTitleOf } from '@/lib/leads/task-title'
import { wordsFor } from '@/lib/menu/model'   // (Call it…, REG-5469) the to-do in the studio's word
import { OutsideBadge } from './outside-person'
import { dueChip } from './task-card-words'
import { dueWordsIn } from '@/lib/leads/task-groups'   // (Vicky's pending calls 2026-11-25, OD-8)
import styles from './todo-line.module.css'

/** A member on a to-do, as a face: the house Avatar's name and colour. */
export type TodoFace = { id: string; name: string; color: string }

/**
 * (the to-do consistency round 2026-11-20 — Vicky: "make sure all the task related are absolutely consistent across the prototype"; lane P2,
 * REG-5600…) **One to-do as a line**, wherever to-dos are listed inside another surface — the Open to-dos card on a lead's and a project's
 * Overview, a milestone's panel. The To-dos list's row in a card's width (tasks-table.tsx, the standard): the ring that ticks (24/300, the
 * filled check pops in — K4) · the title · under it the caption — the kind word when it isn't "General" (K6), where it is when the host lists
 * more than one record's, the due in short words ("Today · 10:00 AM", "Wed 25 Nov · 5:00 PM", "Sun 15 Nov · 10:00 AM · overdue" in red — K1;
 * the full day one hover away) · the faces (24, two then "+n", the outside person's badge in the stack — K2). **The whole line opens the to-do**
 * (K5); the ring keeps its own press. It holds no state — the host keeps a ticked to-do in its place (D8's `kept`).
 */
export function TodoLine({ title, done, kept = false, due, now, kind, where, members = [], outside = null, onTick, tickDisabled = false, onOpen,
  testId, tickTestId, openTestId, metaClassName, group = null }: {
  /** (Vicky's pending calls 2026-11-25, OD-8) The due group the line is drawn in (its key) — inside Overdue its due drops its own "· overdue" (`dueWordsIn`); the name keeps it. */
  group?: string | null
  title: string
  /** The ring is filled: done on record, or ticked here this visit. */
  done: boolean
  /** (D8) Ticked here this visit and kept in its place: the check pops in and the title is struck through. */
  kept?: boolean
  due: Date | null
  /** The host's clock (never Date.now() in render). */
  now: number
  /** The to-do's kind — said first in the caption unless it is "General" (K6). */
  kind?: string | null
  /** Where it is, on a list of more than one record's to-dos. */
  where?: string | null
  members?: readonly TodoFace[]
  outside?: Pick<Outside, 'name' | 'kind' | 'phone'> | null
  /** The ring's press: done, or open again. None — the ring is a picture. */
  onTick?: () => void
  /** A member who may not change it: the ring says so and stays still. */
  tickDisabled?: boolean
  /** The line's press — the to-do's own panel, in place. The pressed line rides along (a panel or a popover may anchor to it). */
  onOpen: (anchor: HTMLElement) => void
  testId?: string
  tickTestId?: string
  openTestId?: string
  /** A host's own class on the caption, composed over the line's, so the host's older selectors keep reading it. */
  metaClassName?: string
}) {
  const chip = dueChip(due, done, now)   // a done (or ticked) to-do's day reads quiet, as the list's
  const late = chip?.tone === 'late'
  const shownKind = kind && kind !== 'General' ? kind : null
  /* the line opens on a press anywhere but its own controls (the ring, the title — each its own press), and never on a press that lands in a
     portalled menu or panel (React's events cross a portal; the DOM doesn't) — a line inside a panel is inside its dialog, so only what is
     inside the line counts */
  const press = (e: MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement
    if (!e.currentTarget.contains(t)) return
    const own = t.closest('button, a, input, [role="menu"], [role="dialog"]')
    if (own && e.currentTarget.contains(own)) return
    onOpen(e.currentTarget)
  }
  return (
    <div className={styles.line} data-todo-line="" data-done={done || undefined} data-kept={kept || undefined} data-late={late || undefined} onClick={press} data-testid={testId}>
      <Tooltip label={done ? 'Reopen' : 'Mark as done'} disabled={!onTick || tickDisabled}>
        {onTick ? (
          <button type="button" className={styles.ring} data-done={done || undefined} aria-pressed={done} disabled={tickDisabled}
                  aria-label={done ? `Reopen ${title}` : `Mark ${title} as completed`} onClick={onTick} data-testid={tickTestId}>
            <Icon name={done ? 'check_circle' : 'radio_button_unchecked'} size={24} weight={300} fill={done} />
          </button>
        ) : (
          <span className={styles.ring} data-done={done || undefined} aria-hidden>
            <Icon name={done ? 'check_circle' : 'radio_button_unchecked'} size={24} weight={300} fill={done} />
          </span>
        )}
      </Tooltip>
      <span className={styles.text}>
        {/* the title is the line's keyboard way in ("Open “…”"): the rest of the line opens it under a pointer or a finger */}
        <button type="button" className={styles.title} aria-label={`Open "${title}"`} onClick={(e) => onOpen((e.currentTarget.closest('[data-todo-line]') as HTMLElement | null) ?? e.currentTarget)}
                data-kb-open data-testid={openTestId}>
          {title}
        </button>
        {shownKind || where || chip ? (
          <span className={metaClassName ? `${styles.meta} ${metaClassName}` : styles.meta}>
            {shownKind ? <span>{shownKind}</span> : null}
            {where ? <>{shownKind ? <span className={styles.dot}>·</span> : null}<span className={styles.where}>{where}</span></> : null}
            {chip && due ? (
              <>
                {shownKind || where ? <span className={styles.dot}>·</span> : null}
                {/* (K1) the day as people say it; the full day and year one hover away and in its name */}
                <Tooltip label={displayDue(due)}>
                  <span className={styles.due} data-tone={chip.tone} aria-label={`Due ${chip.text} (${displayDue(due)})`} data-testid="todo-line-due">{dueWordsIn(chip.text, group)}</span>
                </Tooltip>
              </>
            ) : null}
          </span>
        ) : null}
      </span>
      <TodoFaces members={members} outside={outside} />
    </div>
  )
}

/**
 * (K2) Who a to-do is for, as faces — never a list of names (the names are the stack's label and its tooltip): two faces (24) then "+n", the outside
 * person's badge in the stack, as the To-dos list draws them. The line's own end; (round 6 2026-11-22 — the to-do consistency round's held #13) the
 * Leads listing's to-do popover draws the same at its rows' end. Nothing when nobody is on it.
 */
export function TodoFaces({ members = [], outside = null }: { members?: readonly TodoFace[]; outside?: Pick<Outside, 'name' | 'kind' | 'phone'> | null }) {
  const T = wordsFor('todo')
  const shownFaces = members.slice(0, outside ? 1 : 2)
  const more = members.length - shownFaces.length
  const names = [...members.map((m) => m.name), ...(outside ? [outside.name] : [])]
  if (!names.length) return null
  return (
    <Tooltip label={names.join(', ')}>
      <span className={styles.faces} role="img" aria-label={`${T.One} for ${names.join(', ')}`} data-testid="todo-line-faces">
        {shownFaces.map((m) => <Avatar key={m.id} name={m.name} color={m.color} size={24} tooltip={false} />)}
        {outside ? <OutsideBadge o={outside} /> : null}
        {more > 0 ? <span className={styles.plus} aria-hidden>{`+${more}`}</span> : null}
      </span>
    </Tooltip>
  )
}

/**
 * (the to-do consistency round 2026-11-20) The add row a list of to-do lines ends with — the To-dos list's own (tasks-table.tsx `TitleField`,
 * frame 194): the title box with the quiet ring before it, the ✕ / ✓ pair under its right end. Enter adds and keeps the box for the next one;
 * Enter with nothing typed adds a "Follow up" (the house rule, `taskTitleOf` — its grey placeholder says so); Esc and ✕ leave adding nothing (inside a
 * panel, Esc is the panel's too — the house rule: Esc closes the topmost layer); a press away adds what was typed and closes. `onAdd` resolves whether the add landed — the box empties only then.
 */
export function TodoAddLine({ onAdd, onClose, helper }: { onAdd: (title: string) => Promise<boolean>; onClose: () => void; helper?: string }) {
  const T = wordsFor('todo')
  const [value, setValue] = useState('')
  const busy = useRef(false)
  const left = useRef(false)   // Esc or ✕: the blur that follows (the box leaving, or a panel closing on the same Esc) adds nothing
  const leave = () => { left.current = true; onClose() }
  const field = useRef<HTMLInputElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  /* the box takes the caret and comes into view whole — its ✕ / ✓ and its line under it too (at a panel's foot they sat under the foot) */
  useEffect(() => { field.current?.focus({ preventScroll: true }); wrap.current?.scrollIntoView({ block: 'nearest' }) }, [])
  const add = (title: string, then?: () => void) => {
    if (busy.current) return
    busy.current = true
    void onAdd(title).then((ok) => { if (ok) { setValue(''); then?.() } }).finally(() => { busy.current = false })
  }
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) add(taskTitleOf(value)) }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave() }
  }
  return (
    <div ref={wrap} className={styles.addWrap}>
      <div className={styles.addLine} data-testid="todo-add-line">
        <span className={styles.ring} aria-hidden><Icon name="radio_button_unchecked" size={24} weight={300} /></span>
        <input ref={field} className={styles.addInput} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKeyDown}
               onBlur={(e) => {
                 if (left.current) return
                 if (e.relatedTarget instanceof Node && e.currentTarget.parentElement?.contains(e.relatedTarget)) return   // its own ✕ / ✓
                 if (value.trim()) add(value.trim(), onClose); else onClose()
               }}
               aria-label={`New ${T.one}`} placeholder={BLANK_TASK_TITLE} />
        <span className={styles.confirm}>
          <Tooltip label="Cancel">
            <IconButton icon="close" label="Cancel" size={24} className={styles.confirmBtn} onMouseDown={(e) => e.preventDefault()} onClick={leave} />
          </Tooltip>
          <Tooltip label="Save">
            <IconButton icon="done" label="Save" size={24} variant="filled" className={styles.confirmBtn} onMouseDown={(e) => e.preventDefault()} onClick={() => add(taskTitleOf(value))} />
          </Tooltip>
        </span>
      </div>
      {helper ? <p className={styles.helper}>{helper}</p> : null}
    </div>
  )
}
